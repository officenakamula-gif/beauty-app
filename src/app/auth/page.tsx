'use client'
export const dynamic = 'force-dynamic'
import { notify } from '@/lib/notify'
import { DELETED_MESSAGE, SUSPENDED_MESSAGE, loginErrorMessage } from '@/lib/auth-errors'
import { useState, useEffect, Suspense } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

function AuthContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirect') || '/'
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [role, setRole] = useState<'user' | 'salon'>('user')

  // 共通
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [sentEmail, setSentEmail] = useState('')
  const [isSalon, setIsSalon] = useState(false)

  // ユーザー登録
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [displayName, setDisplayName] = useState('')

  // サロン登録
  const [salonName, setSalonName] = useState('')
  const [salonPhone, setSalonPhone] = useState('')
  const [representativeName, setRepresentativeName] = useState('')
  const [businessType, setBusinessType] = useState<'individual' | 'corporate'>('individual')
  const [acceptingBookings, setAcceptingBookings] = useState(true)
  const [agreed, setAgreed] = useState(false)

  // Googleログイン等に失敗してこの画面に戻ってきたとき（退会済みアカウントなど）
  useEffect(() => {
    const loginError = searchParams.get('login_error')
    if (loginError === 'deleted') notify(DELETED_MESSAGE, 'error')
    else if (loginError === 'suspended') notify(SUSPENDED_MESSAGE, 'error')
    else if (loginError) notify('ログインに失敗しました。もう一度お試しください。', 'error')
  }, [])

  const handleGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`
      }
    })
  }

  const handleForgotPassword = async () => {
    if (!email) { notify('パスワードを再設定するメールアドレスを入力してください'); return }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      // 現在開いているサイトのURLを使う（環境変数の末尾スラッシュ等で、許可URLと食い違わないようにする）
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    if (error) {
      const msg = (error.message || '').toLowerCase()
      if (error.status === 429 || msg.includes('rate limit') || msg.includes('seconds')) {
        notify('短時間に送信が続いたため、送信できませんでした。\n1分ほど待ってから、もう一度お試しください。', 'error')
      } else {
        notify('送信に失敗しました。時間をおいて再度お試しください。', 'error')
      }
      return
    }
    // アドレスの登録有無は伏せて、常に同じ文言を表示する
    notify('パスワード再設定用のメールを送信しました。\nメールが届かない場合は、迷惑メールフォルダもご確認ください。', 'success')
  }

  const handleSubmit = async () => {
    if (!email || !password) { notify('メールアドレスとパスワードを入力してください'); return }

    if (mode === 'register') {
      if (role === 'user' && !fullName) { notify('氏名を入力してください'); return }
      if (role === 'salon') {
        if (!salonName) { notify('サロン名を入力してください'); return }
        if (!salonPhone) { notify('サロンの電話番号を入力してください'); return }
        if (!representativeName) { notify('担当者名を入力してください'); return }
        if (!agreed) { notify('利用規約に同意してください'); return }
      }
    }

    setLoading(true)
    try {
      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role,
              full_name: role === 'user' ? fullName : representativeName,
              salon_name: role === 'salon' ? salonName : null,
              phone: role === 'user' ? (phone || null) : null,
              display_name: role === 'user' ? (displayName || null) : null,
              representative_name: role === 'salon' ? representativeName : null,
              business_type: role === 'salon' ? businessType : null,
              salon_phone: role === 'salon' ? salonPhone : null,
              accepting_bookings: role === 'salon' ? acceptingBookings : null,
            }
          }
        })
        if (error) throw error
        // すでに登録されているアドレス（利用停止中・BAN中を含む）の場合、Supabaseは、列挙攻撃を防ぐため、
        // 「成功したように見える応答」（identities が空）を返す。確認メールは送られず、新しいアカウントも作られない。
        // 「確認メールを送信しました」と誤解させないよう、ここで案内する。
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          notify('このメールアドレスでは新しく登録できません。\nすでに登録済み、またはご利用いただけない可能性があります。登録済みの場合は、ログイン、または「パスワードを忘れた方」をお試しください。心当たりがない場合は、お問い合わせください。', 'error')
          setLoading(false)
          return
        }
        if (data.user) {
          if (role === 'user') {
            await supabase.from('profiles').upsert({
              id: data.user.id,
              username: email,
              role,
              full_name: fullName,
              phone: phone || null,
              display_name: displayName || null,
            }, { onConflict: 'id' })
            notify('確認メールを送信しました。\nメール内のリンクをクリックして登録を完了してください。')
            router.push(redirectTo)
          } else {
            // サロン → 承認待ちで仮登録
            await supabase.from('profiles').upsert({
              id: data.user.id,
              username: email,
              role,
              full_name: representativeName,
              salon_name: salonName,
              salon_phone: salonPhone,
              representative_name: representativeName,
              business_type: businessType,
            }, { onConflict: 'id' })
            // 既にsalonが作られていない場合のみinsert
            const { data: existingSalon } = await supabase
              .from('salons').select('id').eq('owner_id', data.user.id).maybeSingle()
            if (!existingSalon) {
              await supabase.from('salons').insert({
                owner_id: data.user.id,
                name: salonName,
                phone: salonPhone,
                genre: 'ヘアサロン',
                area: '',
                address: '',
                is_active: false,
                status: 'pending',
                accepting_bookings: acceptingBookings,
              })
            }
            notify('確認メールを送信しました。\nメール内のリンクをクリックして登録を完了してください。\n\n※認証後はダッシュボードからサロン情報を入力しておいてください。\n管理者審査後に掲載が開始されます。')
            router.push('/dashboard')
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        const { data: prof } = await supabase.from('profiles').select('role, is_deleted').eq('id', data.user.id).single()
        if (prof?.is_deleted) {
          await supabase.auth.signOut()
          throw new Error(DELETED_MESSAGE)
        }
        if (prof?.role === 'admin') router.push('/admin')
        else if (prof?.role === 'salon') router.push('/dashboard')
        else router.push(redirectTo)
      }
    } catch (err: any) {
      notify(loginErrorMessage(err), 'error')
    }
    setLoading(false)
  }

  const gradStyle: any = {
    background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  }

  const inputStyle: any = {
    width: '100%',
    border: '1.5px solid #DBDBDB',
    borderRadius: 10,
    padding: '11px 14px',
    fontSize: 13,
    fontFamily: 'inherit',
    outline: 'none',
    color: '#111',
    background: '#FAFAFA',
  }

  // メール送信完了画面
  if (emailSent) return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA', display: 'flex', flexDirection: 'column' }}>
      <header className="sp-header" style={{ background: 'white', borderBottom: '1px solid #DBDBDB', padding: '0 32px', height: 56, display: 'flex', alignItems: 'center' }}>
        <Link href="/" style={{ fontSize: 20, fontWeight: 700, textDecoration: 'none', ...gradStyle }}>Salon de beauty</Link>
      </header>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
        <div className="sp-auth-form" style={{ width: '100%', maxWidth: 440 }}>
          <div style={{ background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: 32, textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📧</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#111', marginBottom: 8 }}>確認メールを送信しました</div>
            <div style={{ fontSize: 13, color: '#737373', lineHeight: 1.9, marginBottom: 24 }}>
              <span style={{ fontWeight: 700, color: '#262626' }}>{sentEmail}</span> 宛に確認メールを送りました。<br />
              メール内のリンクをクリックして登録を完了してください。
            </div>
            <div style={{ background: '#F5F5F5', borderRadius: 10, padding: '12px 16px', marginBottom: 16, textAlign: 'left' }}>
              <div style={{ fontSize: 11, color: '#737373', marginBottom: 4 }}>送信元</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#262626' }}>no-reply@mail.app.supabase.io</div>
            </div>
            <div style={{ background: '#FFF8E1', border: '1px solid #FFE082', borderRadius: 10, padding: '10px 14px', marginBottom: 24, fontSize: 12, color: '#7A5800', textAlign: 'left', lineHeight: 1.7 }}>
              ⚠️ 迷惑メールフォルダに入る場合があります。届かない場合はご確認ください。
            </div>
            {isSalon && (
              <div style={{ background: 'linear-gradient(135deg,#FFF0F5,#F5F0FF)', border: '1px solid #E1D5F5', borderRadius: 10, padding: '12px 14px', marginBottom: 24, fontSize: 12, color: '#833AB4', textAlign: 'left', lineHeight: 1.7 }}>
                ✅ 認証後はダッシュボードからサロン情報を入力してください。<br />
                管理者審査後に掲載が開始されます（通常1〜3営業日）。
              </div>
            )}
            <button onClick={() => isSalon ? router.push('/dashboard') : router.push(redirectTo)}
              style={{ width: '100%', background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)', color: 'white', border: 'none', padding: 13, borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              {isSalon ? 'ダッシュボードへ' : 'トップページへ'}
            </button>
            <button onClick={() => setEmailSent(false)}
              style={{ marginTop: 12, width: '100%', background: 'none', color: '#737373', border: '1.5px solid #DBDBDB', padding: 11, borderRadius: 10, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
              メールアドレスを変更する
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA', display: 'flex', flexDirection: 'column' }}>
      <header className="sp-header" style={{ background: 'white', borderBottom: '1px solid #DBDBDB', padding: '0 32px', height: 56, display: 'flex', alignItems: 'center' }}>
        <Link href="/" style={{ fontSize: 20, fontWeight: 700, textDecoration: 'none', ...gradStyle }}>Salon de beauty</Link>
      </header>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
        <div className="sp-auth-form" style={{ width: '100%', maxWidth: 440 }}>

          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ fontSize: 26, fontWeight: 700, ...gradStyle, marginBottom: 6 }}>Salon de beauty</div>
            <div style={{ fontSize: 13, color: '#737373' }}>美容サロン予約サイト</div>
          </div>

          <div style={{ background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: 28 }}>

            {/* モード切替 */}
            <div style={{ display: 'flex', background: '#FAFAFA', borderRadius: 10, padding: 4, marginBottom: 24 }}>
              {(['login', 'register'] as const).map(m => (
                <button key={m} onClick={() => setMode(m)}
                  style={{ flex: 1, padding: '8px 0', fontSize: 13, fontWeight: 700, border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', background: mode === m ? 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)' : 'transparent', color: mode === m ? 'white' : '#737373', transition: 'all 0.2s' }}>
                  {m === 'login' ? 'ログイン' : '新規登録'}
                </button>
              ))}
            </div>

            {/* アカウント種別 */}
            {mode === 'register' && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#737373', marginBottom: 8 }}>アカウント種別</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[{ key: 'user', label: '一般ユーザー' }, { key: 'salon', label: 'サロン掲載' }].map(r => (
                    <button key={r.key} onClick={() => setRole(r.key as any)}
                      style={{ flex: 1, padding: '9px 0', fontSize: 13, fontWeight: 500, border: role === r.key ? 'none' : '1.5px solid #DBDBDB', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', background: role === r.key ? 'linear-gradient(135deg,#FFF0F5,#F5F0FF)' : 'white', color: role === r.key ? '#E1306C' : '#737373', boxShadow: role === r.key ? '0 0 0 1.5px #E1306C' : 'none', transition: 'all 0.15s' }}>
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── ユーザー登録フィールド ── */}
            {mode === 'register' && role === 'user' && (
              <>
                <div style={{ marginBottom: 12 }}>
                  <input type="text" placeholder="氏名（必須）" value={fullName} onChange={e => setFullName(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <input type="tel" placeholder="電話番号（例：090-1234-5678）" value={phone} onChange={e => setPhone(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <input type="text" placeholder="表示名（任意）" value={displayName} onChange={e => setDisplayName(e.target.value)} style={inputStyle} />
                  <div style={{ fontSize: 11, color: '#737373', marginTop: 4, paddingLeft: 2 }}>未入力の場合は氏名が使われます</div>
                </div>
              </>
            )}

            {/* ── サロン登録フィールド ── */}
            {mode === 'register' && role === 'salon' && (
              <>
                <div style={{ background: '#FFF8E1', border: '1px solid #FFE082', borderRadius: 10, padding: '12px 14px', marginBottom: 16, fontSize: 12, color: '#7A5800', lineHeight: 1.7 }}>
                  サロン掲載は管理者による審査があります。<br />
                  申請後、通常1〜3営業日以内に審査結果をメールでご連絡します。
                </div>

                <div style={{ fontSize: 11, fontWeight: 700, color: '#737373', letterSpacing: '0.08em', marginBottom: 8 }}>サロン情報</div>
                <div style={{ marginBottom: 12 }}>
                  <input type="text" placeholder="サロン名（必須）" value={salonName} onChange={e => setSalonName(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <input type="tel" placeholder="サロンの電話番号（必須）" value={salonPhone} onChange={e => setSalonPhone(e.target.value)} style={inputStyle} />
                </div>

                <div style={{ fontSize: 11, fontWeight: 700, color: '#737373', letterSpacing: '0.08em', marginBottom: 8 }}>ネット予約の受付</div>
                <div style={{ marginBottom: 16 }}>
                  <div onClick={() => setAcceptingBookings(!acceptingBookings)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 10, border: acceptingBookings ? '1.5px solid #E1306C' : '1.5px solid #DBDBDB', background: acceptingBookings ? '#FFF0F5' : '#FAFAFA', cursor: 'pointer', userSelect: 'none' }}>
                    <div style={{ width: 40, height: 22, borderRadius: 100, background: acceptingBookings ? 'linear-gradient(45deg,#F77737,#E1306C)' : '#DBDBDB', position: 'relative', flexShrink: 0 }}>
                      <div style={{ position: 'absolute', top: 3, left: acceptingBookings ? 20 : 3, width: 16, height: 16, borderRadius: '50%', background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: acceptingBookings ? '#E1306C' : '#737373' }}>
                      {acceptingBookings ? 'ネット予約を受け付ける' : 'ネット予約は受け付けない（掲載のみ）'}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: '#737373', marginTop: 6, lineHeight: 1.8 }}>
                    OFFでも、サロンの掲載はできます（新規の予約だけ、受け付けません）。あとから、ダッシュボードの「サロン情報」タブで、いつでも切り替えられます。切り替えても、すでに入っている予約は、キャンセルされません。
                  </div>
                </div>

                <div style={{ fontSize: 11, fontWeight: 700, color: '#737373', letterSpacing: '0.08em', marginBottom: 8 }}>担当者情報</div>
                <div style={{ marginBottom: 12 }}>
                  <input type="text" placeholder="担当者名（必須）" value={representativeName} onChange={e => setRepresentativeName(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#737373', marginBottom: 8 }}>事業者区分</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[{ key: 'individual', label: '個人' }, { key: 'corporate', label: '法人' }].map(b => (
                      <button key={b.key} onClick={() => setBusinessType(b.key as any)}
                        style={{ flex: 1, padding: '8px 0', fontSize: 13, fontWeight: 500, border: businessType === b.key ? 'none' : '1.5px solid #DBDBDB', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', background: businessType === b.key ? 'linear-gradient(135deg,#FFF0F5,#F5F0FF)' : 'white', color: businessType === b.key ? '#E1306C' : '#737373', boxShadow: businessType === b.key ? '0 0 0 1.5px #E1306C' : 'none' }}>
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 利用規約同意 */}
                <div style={{ marginBottom: 16, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <input type="checkbox" id="agree" checked={agreed} onChange={e => setAgreed(e.target.checked)}
                    style={{ marginTop: 3, width: 16, height: 16, cursor: 'pointer', flexShrink: 0 }} />
                  <label htmlFor="agree" style={{ fontSize: 12, color: '#555', lineHeight: 1.7, cursor: 'pointer' }}>
                    <span style={{ color: '#833AB4', fontWeight: 700 }}>利用規約</span>および
                    <span style={{ color: '#833AB4', fontWeight: 700 }}>プライバシーポリシー</span>
                    に同意します。スパム・いたずら掲載が確認された場合は即時削除・利用停止となります。
                  </label>
                </div>
              </>
            )}

            {/* メールアドレス */}
            <div style={{ marginBottom: 12 }}>
              <input type="email" placeholder="メールアドレス" value={email} onChange={e => setEmail(e.target.value)} style={inputStyle} />
            </div>

            {/* パスワード */}
            <div style={{ marginBottom: 20 }}>
              <input type="password" placeholder={mode === 'register' ? 'パスワード（8文字以上）' : 'パスワード'} value={password} onChange={e => setPassword(e.target.value)} style={inputStyle} />
            </div>

            <button onClick={handleSubmit} disabled={loading}
              style={{ width: '100%', background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)', color: 'white', border: 'none', padding: 13, borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: loading ? 0.6 : 1 }}>
              {loading ? '処理中...' : mode === 'login' ? 'ログイン' : role === 'salon' ? '掲載を申請する' : '登録する'}
            </button>

            {mode === 'login' && (
              <div style={{ textAlign: 'center', marginTop: 12 }}>
                <button type="button" onClick={handleForgotPassword}
                  style={{ background: 'none', border: 'none', color: '#E1306C', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'underline' }}>
                  パスワードを忘れた方
                </button>
              </div>
            )}

            {/* Googleログイン（ユーザーのみ） */}
            {(mode === 'login' || role === 'user') && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0' }}>
                  <div style={{ flex: 1, height: 1, background: '#DBDBDB' }} />
                  <span style={{ fontSize: 11, color: '#737373' }}>または</span>
                  <div style={{ flex: 1, height: 1, background: '#DBDBDB' }} />
                </div>
                <button onClick={handleGoogleLogin}
                  style={{ width: '100%', background: 'white', color: '#262626', border: '1.5px solid #DBDBDB', padding: 12, borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                  <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
                    <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
                    <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
                    <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
                  </svg>
                  Googleで{mode === 'login' ? 'ログイン' : '登録'}
                </button>
              </>
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <Link href="/" style={{ fontSize: 13, color: '#737373', textDecoration: 'none' }}>トップページに戻る</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ color: '#737373', fontSize: 13 }}>読み込み中...</div></div>}>
      <AuthContent />
    </Suspense>
  )
}