export const DELETED_MESSAGE = 'このアカウントは退会済みのためログインできません。'
export const SUSPENDED_MESSAGE = 'このアカウントは利用停止中のためログインできません。心当たりがない場合は、お問い合わせください。'

// ログイン・新規登録時のエラーを、利用者向けの日本語にする
export const loginErrorMessage = (err: any): string => {
  const msg = String(err?.message || '')
  // 退会済みのアカウントは、ログイン用のメールアドレスが匿名化されているため、通常の「正しくありません」になる
  if (err?.code === 'user_banned' || /banned/i.test(msg)) return SUSPENDED_MESSAGE
  // BANされたメールアドレスでの新規登録（データベース側で拒否される）
  if (/database error saving new user/i.test(msg)) return 'このメールアドレスでは登録できません。心当たりがない場合は、お問い合わせください。'
  if (/invalid login credentials/i.test(msg)) return 'メールアドレスまたはパスワードが正しくありません。'
  if (/email not confirmed/i.test(msg)) return 'メールアドレスの確認が済んでいません。確認メールのリンクを開いてください。'
  return msg || 'ログインに失敗しました。'
}
