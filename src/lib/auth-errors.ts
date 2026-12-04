export const DELETED_MESSAGE = 'このアカウントは退会済みのためログインできません。'

// ログイン時のエラーを、利用者向けの日本語にする
export const loginErrorMessage = (err: any): string => {
  const msg = String(err?.message || '')
  if (err?.code === 'user_banned' || /banned/i.test(msg)) return DELETED_MESSAGE
  if (/invalid login credentials/i.test(msg)) return 'メールアドレスまたはパスワードが正しくありません。'
  if (/email not confirmed/i.test(msg)) return 'メールアドレスの確認が済んでいません。確認メールのリンクを開いてください。'
  return msg || 'ログインに失敗しました。'
}
