import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// サービスロールキーはサーバー側のみで使用する
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const MAX_SUBJECT = 200
const MAX_HTML = 50_000
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  // 1. ログイン済みユーザーのみ（Authorization: Bearer <アクセストークン>）
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: authData, error: authError } = await supabase.auth.getUser(token)
  const user = authData?.user
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // 2. 入力チェック（宛先は to か salonId のどちらか）
  let body: { to?: unknown; salonId?: unknown; subject?: unknown; html?: unknown }
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }) }
  const { subject, html, salonId } = body
  let to = body.to
  if (typeof subject !== 'string' || !subject || subject.length > MAX_SUBJECT ||
      typeof html !== 'string' || !html || html.length > MAX_HTML) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  // 3. 宛先の決定と制限
  const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const isAdmin = me?.role === 'admin'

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
  if (!isAdmin && typeof salonId !== 'string' && user.email?.toLowerCase() !== to.toLowerCase()) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // 4. 送信
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'BeautyBook <onboarding@resend.dev>',
      to,
      subject,
      html,
    }),
  })

  if (!res.ok) {
    console.error('Resend error:', await res.text())
    return NextResponse.json({ error: 'Send failed' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
