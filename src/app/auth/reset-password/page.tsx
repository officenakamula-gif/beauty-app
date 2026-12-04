'use client'
export const dynamic = 'force-dynamic'
import { notify } from '@/lib/notify'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { passwordUpdateErrorMessage } from '@/lib/auth-errors'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [checked, setChecked] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    // メールのリンクから開くと、再設定用のセッションが自動で作られる
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') { setReady(true); setChecked(true) }
    })
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true)
      setChecked(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const handleSubmit = async () => {
    if (password.length < 8) { notify('パスワードは8文字以上で入力してください'); return }
    if (password !== confirm) { notify('パスワードが一致しません'); return }
    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (error) {
      console.error('パスワード変更の失敗:', error.name, (error as any).code, error.message)
      notify(passwordUpdateErrorMessage(error), 'error')
      return
    }
    setDone(true)
    await supabase.auth.signOut()
    setTimeout(() => router.push('/auth'), 2500)
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', border: '1.5px solid #DBDBDB', borderRadius: 10, padding: '11px 14px',
    fontSize: 13, fontFamily: 'inherit', outline: 'none', color: '#111', background: '#FAFAFA',
  }

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 400, background: 'white', border: '1px solid #DBDBDB', borderRadius: 16, padding: 24 }}>
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16, textAlign: 'center' }}>パスワードの再設定</h1>

        {done ? (
          <p style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.8 }}>
            パスワードを変更しました。<br />ログイン画面に移動します。
          </p>
        ) : !checked ? (
          <p style={{ fontSize: 13, textAlign: 'center', color: '#737373' }}>確認中...</p>
        ) : !ready ? (
          <div style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.8 }}>
            <p>リンクが無効、または有効期限が切れています。</p>
            <p style={{ marginBottom: 16 }}>ログイン画面から、もう一度再設定メールを送信してください。</p>
            <Link href="/auth" style={{ color: '#E1306C', fontWeight: 700 }}>ログイン画面へ</Link>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 12 }}>
              <input type="password" placeholder="新しいパスワード（8文字以上）" value={password} onChange={e => setPassword(e.target.value)} style={inputStyle} />
            </div>
            <div style={{ marginBottom: 20 }}>
              <input type="password" placeholder="新しいパスワード（確認）" value={confirm} onChange={e => setConfirm(e.target.value)} style={inputStyle} />
            </div>
            <button onClick={handleSubmit} disabled={loading}
              style={{ width: '100%', background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)', color: 'white', border: 'none', padding: 13, borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: loading ? 0.6 : 1 }}>
              {loading ? '処理中...' : 'パスワードを変更する'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
