// ブラウザ標準の confirm() / prompt() の代わりに使う、画面内の確認ダイアログ
// 使い方:
//   if (!(await confirmDialog('削除しますか？'))) return
//   const reason = await promptDialog('却下理由を入力してください')   // キャンセル時は null
// メッセージの1行目が見出し、2行目以降が説明文になる。
export type DialogOptions = {
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean        // 取り消せない操作は赤いボタンにする（省略時は文面から自動判定）
  placeholder?: string    // promptDialog のみ
}

export type DialogRequest = {
  id: number
  kind: 'confirm' | 'prompt'
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  danger: boolean
  placeholder: string
  resolve: (value: boolean | string | null) => void
}

type Listener = (req: DialogRequest) => void
const listeners = new Set<Listener>()
let seq = 0

export const subscribeDialog = (fn: Listener) => {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

const DANGER_WORDS = /削除|退会|キャンセル|ブロック|解除|却下/

// 文面から、確認ボタンの文言を決める（個別に指定したい場合は opts.confirmLabel を使う）
const guessConfirmLabel = (text: string): string => {
  if (/削除/.test(text)) return '削除する'
  if (/退会/.test(text)) return '退会する'
  if (/キャンセル/.test(text)) return 'キャンセルする'
  if (/ブロックを解除|連携を解除|解除/.test(text)) return '解除する'
  if (/ブロック/.test(text)) return 'ブロックする'
  if (/承認/.test(text)) return '承認する'
  if (/振込/.test(text)) return '完了にする'
  return 'OK'
}

// サロン名などの「…」で囲まれた部分には、「退会」などの語が含まれることがある。
// 文言・色の判定では、その部分を除いて、本来の操作の語だけで判断する。
const withoutQuoted = (text: string) => text.replace(/「[^」]*」/g, '')

const open = (kind: 'confirm' | 'prompt', message: string, opts: DialogOptions = {}) =>
  new Promise<boolean | string | null>(resolve => {
    // 画面（DialogHost）が無い場合は、標準のダイアログにフォールバックする
    if (listeners.size === 0) {
      if (typeof window === 'undefined') { resolve(kind === 'prompt' ? null : false); return }
      if (kind === 'confirm') resolve(window.confirm(message))
      else resolve(window.prompt(message))
      return
    }
    const [first, ...rest] = String(message).split('\n')
    const req: DialogRequest = {
      id: ++seq,
      kind,
      title: first.trim(),
      body: rest.join('\n').trim(),
      confirmLabel: opts.confirmLabel ?? (kind === 'prompt' ? '送信する' : guessConfirmLabel(withoutQuoted(message))),
      cancelLabel: opts.cancelLabel ?? '戻る',
      danger: opts.danger ?? (kind === 'confirm' && DANGER_WORDS.test(withoutQuoted(message))),
      placeholder: opts.placeholder ?? '',
      resolve,
    }
    listeners.forEach(fn => fn(req))
  })

export const confirmDialog = (message: string, opts?: DialogOptions) =>
  open('confirm', message, opts) as Promise<boolean>

export const promptDialog = (message: string, opts?: DialogOptions) =>
  open('prompt', message, opts) as Promise<string | null>
