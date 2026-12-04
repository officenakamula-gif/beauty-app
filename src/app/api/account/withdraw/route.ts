import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// サービスロールキーはサーバー側のみで使用する
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// 退会処理。本人のみ実行できる。
// 退会は、データベースの関数 withdraw_account で、まとめて（途中で止まらないように）行う。
//  ・退会の印、ログイン用メールアドレスの匿名化（元のアドレスは別に保管。同じアドレスで再入会できるようになる）
//  ・ログイン禁止、Google等の連携の解除、全端末のログイン状態の破棄
//  ・サロンの非公開化（DBのトリガー）
//  ・予約履歴などの記録は、旧アカウントに残る（再入会後の新アカウントには引き継がない）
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

  const { error } = await supabase.rpc('withdraw_account', { uid: user.id })
  if (error) {
    console.error('withdraw failed', error)
    return NextResponse.json({ error: '退会処理に失敗しました' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
