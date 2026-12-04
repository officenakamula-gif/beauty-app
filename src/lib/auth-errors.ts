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

// パスワード変更（再設定）に失敗したときの理由を、利用者向けの日本語にする
export const passwordUpdateErrorMessage = (err: any): string => {
  const msg = String(err?.message || '')
  if (err?.code === 'same_password' || /different from the old password/i.test(msg)) {
    return '以前と同じパスワードは使えません。別のパスワードを入力してください。'
  }
  if (err?.code === 'weak_password' || /weak|pwned|easy to guess|should contain/i.test(msg)) {
    return 'このパスワードは安全性が低いため使えません。長さを増やし、英字・数字・記号を組み合わせてください。'
  }
  if (err?.name === 'AuthSessionMissingError' || err?.code === 'session_not_found' || /session (missing|not found)|expired|invalid.*(token|jwt)/i.test(msg)) {
    return '再設定のリンクが無効、または有効期限が切れています。ログイン画面から、もう一度、再設定メールを送信してください。'
  }
  if (err?.status === 429 || /rate limit/i.test(msg)) {
    return '短時間に操作が続いたため、変更できませんでした。しばらく待ってから、もう一度お試しください。'
  }
  return 'パスワードを変更できませんでした。もう一度お試しください。解決しない場合は、お問い合わせください。'
}
