import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { emailTemplates } from '@/lib/email'

// サービスロールキーはサーバー側のみで使用する
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const MAX_SUBJECT = 200
const MAX_HTML = 50_000
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Resend で1通送る。失敗したときは理由をサーバーのログに残す。
const sendViaResend = async (to: string, subject: string, html: string): Promise<boolean> => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'Salon de beauty <onboarding@resend.dev>',
      // 返信先（任意）。送信元が noreply の場合に、お客様の返信が、問い合わせ窓口に届くようにする
      ...(process.env.RESEND_REPLY_TO ? { reply_to: process.env.RESEND_REPLY_TO } : {}),
      to,
      subject,
      html,
    }),
  })
  if (!res.ok) {
    console.error('Resend error:', res.status, await res.text())
    return false
  }
  return true
}

export async function POST(request: Request) {
  // 1. ログイン済みユーザーのみ（Authorization: Bearer <アクセストークン>）
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: authData, error: authError } = await supabase.auth.getUser(token)
  const user = authData?.user
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: { to?: unknown; salonId?: unknown; subject?: unknown; html?: unknown; reservationId?: unknown; event?: unknown }
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }) }

  const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const isAdmin = me?.role === 'admin'

  // ---- 予約の通知（サロンが承認・キャンセルしたとき。お客様とサロンの両方へ送る） ----
  if (typeof body.reservationId === 'string') {
    if (body.event !== 'confirmed' && body.event !== 'cancelled') {
      return NextResponse.json({ error: 'Bad request' }, { status: 400 })
    }
    const { data: r } = await supabase
      .from('reservations')
      .select('user_id, reserved_at, salons(name, owner_id), menus(name)')
      .eq('id', body.reservationId)
      .single()
    const salon: any = Array.isArray(r?.salons) ? r?.salons[0] : r?.salons
    const menu: any = Array.isArray(r?.menus) ? r?.menus[0] : r?.menus
    if (!r || !salon) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    // その予約を受けているサロンのオーナー（または管理者）だけが送れる
    if (!isAdmin && salon.owner_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: customer } = await supabase
      .from('profiles').select('username, is_deleted').eq('id', r.user_id).single()
    const { data: owner } = await supabase
      .from('profiles').select('username, is_deleted').eq('id', salon.owner_id).single()

    const dateStr = new Date(r.reserved_at).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' })
    const menuName = menu?.name || ''
    const customerEmail = customer?.username || ''

    const mails: { to: string; subject: string; html: string }[] = []
    if (body.event === 'confirmed') {
      if (customerEmail && !customer?.is_deleted) mails.push({ to: customerEmail, ...emailTemplates.reservationConfirmed(salon.name, menuName, dateStr) })
      if (owner?.username && !owner.is_deleted) mails.push({ to: owner.username, ...emailTemplates.salonReservationConfirmed(customerEmail, menuName, dateStr) })
    } else {
      if (customerEmail && !customer?.is_deleted) mails.push({ to: customerEmail, ...emailTemplates.reservationCancelled(salon.name, menuName, dateStr, 'cancelled') })
      if (owner?.username && !owner.is_deleted) mails.push({ to: owner.username, ...emailTemplates.salonReservationCancelled(customerEmail, menuName, dateStr, 'salon') })
    }

    let ok = 0
    for (const m of mails) { if (await sendViaResend(m.to, m.subject, m.html)) ok++ }
    if (mails.length > 0 && ok === 0) return NextResponse.json({ error: 'Send failed' }, { status: 500 })
    return NextResponse.json({ success: true, sent: ok, total: mails.length })
  }

  // ---- 通常の送信 ----
  const { subject, html, salonId } = body
  let to = body.to
  if (typeof subject !== 'string' || !subject || subject.length > MAX_SUBJECT ||
      typeof html !== 'string' || !html || html.length > MAX_HTML) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  if (typeof salonId === 'string') {
    // サロンのオーナー宛（オーナーのアドレスはサーバー側でのみ参照し、画面には返さない）
    const { data: salon } = await supabase.from('salons').select('owner_id').eq('id', salonId).single()
    if (!salon) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const { data: owner } = await supabase
      .from('profiles').select('username, is_deleted').eq('id', salon.owner_id).single()
    if (!owner?.username || owner.is_deleted) return NextResponse.json({ skipped: true })
    to = owner.username
  }

  if (typeof to !== 'string' || !EMAIL_RE.test(to)) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }
  // 管理者は任意の宛先。それ以外は「自分」か「指定サロンのオーナー」だけ。
  if (!isAdmin && typeof salonId !== 'string' && user.email?.toLowerCase() !== to.toLowerCase()) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  if (!(await sendViaResend(to, subject, html))) return NextResponse.json({ error: 'Send failed' }, { status: 500 })
  return NextResponse.json({ success: true })
}
