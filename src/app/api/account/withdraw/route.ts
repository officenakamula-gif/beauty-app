import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// サービスロールキーはサーバー側のみで使用する
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// 退会処理。本人のみ実行できる。
//  1. profiles に退会の印を付ける（サロンの非公開化は、DBのトリガーが行う）
//  2. Supabase Auth 側でユーザーをログイン禁止にする（パスワード・Googleのどちらでも入れなくなる）
//  3. 全端末のログイン状態を破棄する
export async function POST(request: Request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: authData, error: authError } = await supabase.auth.getUser(token)
  const user = authData?.user
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: prof } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (prof?.role === 'admin') {
    return NextResponse.json({ error: '管理者アカウントは退会できません' }, { status: 403 })
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq('id', user.id)
  if (profileError) {
    console.error('withdraw: profile update failed', profileError)
    return NextResponse.json({ error: '退会処理に失敗しました' }, { status: 500 })
  }

  // 約100年間のログイン禁止（運営が解除する場合は ban_duration: 'none'）
  const { error: banError } = await supabase.auth.admin.updateUserById(user.id, { ban_duration: '876000h' })
  if (banError) {
    console.error('withdraw: ban failed', banError)
    return NextResponse.json({ error: '退会処理に失敗しました' }, { status: 500 })
  }

  try {
    await supabase.auth.admin.signOut(token, 'global')
  } catch (err) {
    console.error('withdraw: global signOut failed', err)
  }

  return NextResponse.json({ success: true })
}
