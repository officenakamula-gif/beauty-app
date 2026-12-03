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

  // 2. 入力チェック
  let body: { to?: unknown; subject?: unknown; html?: unknown }
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }) }
  const { to, subject, html } = body
  if (typeof to !== 'string' || !EMAIL_RE.test(to) ||
      typeof subject !== 'string' || !subject || subject.length > MAX_SUBJECT ||
      typeof html !== 'string' || !html || html.length > MAX_HTML) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  // 3. 宛先の制限（管理者は任意、それ以外は「自分」か「サロン」宛のみ）
  const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const isAdmin = me?.role === 'admin'
  if (!isAdmin) {
    const toLower = to.toLowerCase()
    const isSelf = user.email?.toLowerCase() === toLower
    let isSalon = false
    if (!isSelf) {
      const { data: target } = await supabase
        .from('profiles').select('role').ilike('username', toLower).maybeSingle()
      isSalon = target?.role === 'salon'
    }
    if (!isSelf && !isSalon) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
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
