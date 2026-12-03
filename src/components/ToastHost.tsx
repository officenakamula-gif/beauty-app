'use client'
import { useEffect, useState } from 'react'
import { subscribeNotify, type ToastItem } from '@/lib/notify'

export default function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => {
    return subscribeNotify(t => {
      setItems(prev => [...prev.slice(-3), t])
      // エラーは長めに表示する
      setTimeout(() => setItems(prev => prev.filter(x => x.id !== t.id)), t.type === 'error' ? 8000 : 5000)
    })
  }, [])

  if (items.length === 0) return null
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {items.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`} onClick={() => setItems(prev => prev.filter(x => x.id !== t.id))}>
          <span className="toast-icon" aria-hidden="true">{t.type === 'success' ? '✓' : t.type === 'error' ? '!' : 'i'}</span>
          <span className="toast-msg">{t.message}</span>
          <span className="toast-close" aria-label="閉じる">×</span>
        </div>
      ))}
    </div>
  )
}
