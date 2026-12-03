// ブラウザ標準の alert() の代わりに使う、画面内の通知（トースト）
// 使い方: notify('保存しました') / notify('失敗しました', 'error')
// type を省略した場合は、メッセージの内容から自動で判定する。
export type NotifyType = 'success' | 'error' | 'info'
export type ToastItem = { id: number; message: string; type: NotifyType }

type Listener = (t: ToastItem) => void
const listeners = new Set<Listener>()
let seq = 0

export const subscribeNotify = (fn: Listener) => {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

const guessType = (message: string): NotifyType => {
  if (/^❌|エラー|失敗|できません|できませんでした|入力してください|選択してください|必須|無効|正しく|一致しません|拒否|禁止|見つかりません|ログインが必要/.test(message)) return 'error'
  if (/^✅|しました|完了|成功|送信しました|保存|更新|追加|削除/.test(message)) return 'success'
  return 'info'
}

export const notify = (message: unknown, type?: NotifyType) => {
  const text = String(message ?? '')
  if (!text) return
  const item: ToastItem = { id: ++seq, message: text, type: type ?? guessType(text) }
  // 画面（ToastHost）が無い場合（サーバー側など）は、コンソールに出す
  if (listeners.size === 0) { console.log('[notify]', text); return }
  listeners.forEach(fn => fn(item))
}
