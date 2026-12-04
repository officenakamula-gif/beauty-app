'use client'
import { useEffect, useRef, useState } from 'react'
import { subscribeDialog, type DialogRequest } from '@/lib/confirm'

export default function DialogHost() {
  const [queue, setQueue] = useState<DialogRequest[]>([])
  const [text, setText] = useState('')
  const cancelRef = useRef<HTMLButtonElement>(null)
  const okRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const current = queue[0]

  useEffect(() => subscribeDialog(req => setQueue(prev => [...prev, req])), [])

  const close = (value: boolean | string | null) => {
    if (!current) return
    current.resolve(value)
    setText('')
    setQueue(prev => prev.slice(1))
  }
  const cancel = () => close(current?.kind === 'prompt' ? null : false)
  const ok = () => close(current?.kind === 'prompt' ? text : true)

  // 表示したら、操作しやすい位置にフォーカスする（取り消せない操作は「戻る」を先に選ぶ）
  useEffect(() => {
    if (!current) return
    const t = setTimeout(() => {
      if (current.kind === 'prompt') inputRef.current?.focus()
      else if (current.danger) cancelRef.current?.focus()
      else okRef.current?.focus()
    }, 0)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); cancel() } }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id])

  if (!current) return null
  return (
    <div className="dialog-overlay" onMouseDown={e => { if (e.target === e.currentTarget) cancel() }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div id="dialog-title" className="dialog-title">{current.title}</div>
        {current.body && <div className="dialog-body">{current.body}</div>}
        {current.kind === 'prompt' && (
          <textarea ref={inputRef} className="dialog-input" rows={3} value={text} placeholder={current.placeholder}
            onChange={e => setText(e.target.value)} />
        )}
        <div className="dialog-actions">
          <button ref={cancelRef} type="button" className="dialog-btn dialog-btn-cancel" onClick={cancel}>{current.cancelLabel}</button>
          <button ref={okRef} type="button" className={`dialog-btn ${current.danger ? 'dialog-btn-danger' : 'dialog-btn-ok'}`} onClick={ok}>{current.confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
