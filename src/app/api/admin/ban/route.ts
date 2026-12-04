import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// サービスロールキーはサーバー側のみで使用する
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// 管理者による、永久BAN（action: 'ban'）と解除（action: 'unban'）
//  ban  : ログイン禁止・全端末のログイン状態の破棄・同じメールアドレスでの再登録の拒否・サロンの非公開
//  unban: 上記のログイン禁止と再登録の拒否を解除（サロンの再公開は、管理画面で再度承認する）
export async function POST(request: Request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: authData, error: authError } = await supabase.auth.getUser(token)
  const admin = authData?.user
  if (authError || !admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: me } = await supabase.from('profiles').select('role').eq('id', admin.id).single()
  if (me?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  let body: { action?: unknown; userId?: unknown; reason?: unknown }
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }) }
  const { action, userId } = body
  if ((action !== 'ban' && action !== 'unban') || typeof userId !== 'string' || !UUID_RE.test(userId)) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }
  if (userId === admin.id) return NextResponse.json({ error: '自分自身は操作できません' }, { status: 400 })

  const { data: target } = await supabase.from('profiles').select('role').eq('id', userId).single()
  if (!target) return NextResponse.json({ error: 'ユーザーが見つかりません' }, { status: 404 })
  if (target.role === 'admin') return NextResponse.json({ error: '管理者は操作できません' }, { status: 403 })

  if (action === 'ban') {
    const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
    if (!reason || reason.length > 500) return NextResponse.json({ error: '理由は1〜500文字で入力してください' }, { status: 400 })
    const { error } = await supabase.rpc('ban_account', { uid: userId, why: reason, actor: admin.id })
    if (error) {
      console.error('ban failed', error)
      return NextResponse.json({ error: 'BANに失敗しました' }, { status: 500 })
    }
  } else {
    const { error } = await supabase.rpc('unban_account', { uid: userId, actor: admin.id })
    if (error) {
      console.error('unban failed', error)
      return NextResponse.json({ error: '解除に失敗しました' }, { status: 500 })
    }
  }
  return NextResponse.json({ success: true })
}
