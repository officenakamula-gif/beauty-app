import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// パスワード再設定メールのリンクが、別のページ（トップなど）に着地した場合でも、
// 新しいパスワードの入力画面へ送る。ログイン画面や他の処理が先に動かないよう、
// クライアント生成より前に判定する。
if (typeof window !== 'undefined') {
  const hash = window.location.hash || ''
  if (hash.includes('type=recovery') && window.location.pathname !== '/auth/reset-password') {
    window.location.replace('/auth/reset-password' + hash)
  }
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)