'use client'
export const dynamic = 'force-dynamic'
import { confirmDialog } from '@/lib/confirm'
import { notify } from '@/lib/notify'
import { withdrawAccount } from '@/lib/account'
import { DELETED_MESSAGE } from '@/lib/auth-errors'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { sendEmail, sendEmailToSalonOwner, emailTemplates } from '@/lib/email'

export default function MyPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [reservations, setReservations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [withdrawing, setWithdrawing] = useState(false)

  useEffect(() => { init() }, [])

  const init = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth'); return }
    const { data: me } = await supabase.from('profiles').select('is_deleted').eq('id', user.id).single()
    if (me?.is_deleted) { await supabase.auth.signOut(); notify(DELETED_MESSAGE, 'error'); router.push('/'); return }
    setUser(user)
    const { data } = await supabase
      .from('reservations')
      .select('*, salons(name, area, address, phone, owner_id), menus(name, price, duration), stylists(name)')
      .eq('user_id', user.id)
      .order('reserved_at', { ascending: false })
    setReservations(data || [])
    setLoading(false)
  }

  const cancelReservation = async (id: string) => {
    const res = reservations.find(r => r.id === id)
    if (!res) return
    // pendingのみキャンセル可
    if (res.status !== 'pending') return
    if (!await confirmDialog('予約をキャンセルしますか？\nキャンセル後は取り消せません。')) return

    await supabase.from('reservations').update({
      status: 'cancelled',
      cancelled_by: 'user', // 決済実装時の返金判定用フラグ
    }).eq('id', id)
    setReservations(reservations.map(r => r.id === id ? { ...r, status: 'cancelled', cancelled_by: 'user' } : r))

    // メール送信
    const dateStr = new Date(res.reserved_at).toLocaleString('ja-JP')
    const menuName = res.menus?.name || ''
    const salonName = res.salons?.name || ''

    // ユーザー自身にキャンセル確認メール
    if (user?.email) await sendEmail(
      user.email,
      ...Object.values(emailTemplates.reservationCancelled(salonName, menuName, dateStr, 'user_cancelled')) as [string, string]
    )

    // サロンオーナーにキャンセル通知メール
    if (res.salon_id) await sendEmailToSalonOwner(
      res.salon_id,
      ...Object.values(emailTemplates.salonReservationCancelled(user?.email || '', menuName, dateStr, 'user')) as [string, string]
    )
  }

  // 退会処理（データは残す・フラグのみ更新）
  const handleWithdraw = async () => {
    if (!await confirmDialog('退会しますか？\n\n予約履歴などのデータは保持されますが、ログインできなくなります。\nこの操作は取り消せません。')) return
    if (!await confirmDialog('本当に退会しますか？')) return
    setWithdrawing(true)
    try {
      const withdrawResult = await withdrawAccount()
            if (!withdrawResult.ok) {
                notify('退会処理に失敗しました。' + (withdrawResult.error ? '\n' + withdrawResult.error : ''), 'error')
                setWithdrawing(false)
                return
            }
      await supabase.auth.signOut()
      notify('退会処理が完了しました。ご利用ありがとうございました。')
      router.push('/')
    } catch (err: any) {
      notify('エラーが発生しました: ' + err.message)
      setWithdrawing(false)
    }
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontSize: 13, color: '#737373' }}>読み込み中...</div>
    </div>
  )

  const statusConfig: any = {
    pending:   { label: '承認待ち',    bg: '#FFF8E1', color: '#F57F17' },
    confirmed: { label: '予約確定',    bg: '#E8F5E9', color: '#2E7D32' },
    cancelled: { label: 'キャンセル',  bg: '#FFEBEE', color: '#C62828' },
    completed: { label: '来店完了',    bg: '#F3E5F5', color: '#6A1B9A' },
    expired:   { label: 'タイムアウト', bg: '#FAFAFA', color: '#737373' },
  }

  const activeRes = reservations.filter(r => ['pending', 'confirmed'].includes(r.status))
  const pastRes = reservations.filter(r => ['cancelled', 'completed', 'expired'].includes(r.status))

  const gradText = { background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' } as any

  const ShareButtons = ({ salonId, salonName, menuName }: { salonId: string, salonName: string, menuName: string }) => {
    const salonUrl = `${window.location.origin}/salons/${salonId}`  // 現在開いているサイトのURL（ドメインを変えても、そのまま動く）
    const shareText = `✂️ ${salonName} で ${menuName} を体験しました！\n${salonUrl}\n#SalonDeBeauty`
    const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`
    return (
      <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
        <a href={xUrl} target="_blank" rel="noopener noreferrer"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, padding: '7px 16px', borderRadius: 8, background: '#000', color: 'white', textDecoration: 'none' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          Xでシェア
        </a>
        <button onClick={() => { navigator.clipboard.writeText(shareText); notify('コピーしました！インスタグラムに貼り付けてシェアしてください。') }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, padding: '7px 16px', borderRadius: 8, background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4)', color: 'white', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" stroke="white" strokeWidth="2"/><circle cx="12" cy="12" r="5" stroke="white" strokeWidth="2"/><circle cx="17.5" cy="6.5" r="1.5" fill="white"/></svg>
          インスタ用コピー
        </button>
      </div>
    )
  }

  const Card = ({ res, past }: { res: any, past: boolean }) => (
    <div style={{ background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: '18px 20px', marginBottom: 10, opacity: past ? 0.65 : 1 }}>
      <div className="sp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 12px', borderRadius: 100, background: statusConfig[res.status]?.bg, color: statusConfig[res.status]?.color }}>
          {statusConfig[res.status]?.label}
        </span>
        <span style={{ fontSize: 11, color: '#737373' }}>{new Date(res.reserved_at).toLocaleString('ja-JP')}</span>
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{res.salons?.name}</div>
      <div style={{ fontSize: 12, color: '#737373', lineHeight: 1.8 }}>
        {res.salons?.area}<br />
        {res.menus?.name}
        {res.stylists?.name && <>&nbsp;&nbsp;/&nbsp;&nbsp;担当：{res.stylists.name}</>}
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, marginTop: 8, ...gradText }}>¥{res.menus?.price?.toLocaleString()}</div>

      {!past && res.status === 'pending' && (
        <div style={{ marginTop: 12, background: '#FFF8E1', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#8A6914', lineHeight: 1.6 }}>
          サロンの承認をお待ちください。タイムアウト：{new Date(res.timeout_at).toLocaleString('ja-JP')}
        </div>
      )}
      {!past && res.status === 'confirmed' && (
        <>
          <div style={{ marginTop: 12, background: '#E8F5E9', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#2E7D32', fontWeight: 500, lineHeight: 1.7 }}>
            予約が確定しました。ご来店をお楽しみに。
          </div>
          {/* Googleカレンダーに追加ボタン */}
          {(() => {
            const start = new Date(res.reserved_at)
            const end = new Date(start.getTime() + (res.menus?.duration || 60) * 60 * 1000)
            const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
            const title = encodeURIComponent(`${res.salons?.name} / ${res.menus?.name}`)
            const details = encodeURIComponent(`担当：${res.stylists?.name || '指名なし'}
メニュー：${res.menus?.name}`)
            const location = encodeURIComponent(`${res.salons?.area || ''} ${res.salons?.address || ''}`.trim())
            const calUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${fmt(start)}/${fmt(end)}&details=${details}&location=${location}`
            return (
              <a href={calUrl} target="_blank" rel="noopener noreferrer"
                style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, padding: '7px 14px', borderRadius: 8, background: 'white', color: '#4285F4', border: '1.5px solid #4285F4', textDecoration: 'none' }}>
                <svg width="13" height="13" viewBox="0 0 24 24"><path d="M19.5 3h-3V1.5h-1.5V3h-9V1.5H4.5V3h-3C.675 3 0 3.675 0 4.5v15C0 20.325.675 21 1.5 21h18c.825 0 1.5-.675 1.5-1.5v-15C21 3.675 20.325 3 19.5 3zm0 16.5h-18V7.5h18v12z" fill="#4285F4"/></svg>
                Googleカレンダーに追加
              </a>
            )
          })()}
          {/* confirmed後はキャンセル不可・サロンへ連絡を促す */}
          <div style={{ marginTop: 8, background: '#FFF8E1', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#8A6914', lineHeight: 1.7 }}>
            予約確定後のキャンセルはサロンへ直接ご連絡ください。
            {res.salons?.phone && (
              <div style={{ marginTop: 4, fontWeight: 700 }}>
                📞 <a href={`tel:${res.salons.phone}`} style={{ color: '#8A6914' }}>{res.salons.phone}</a>
              </div>
            )}
          </div>
        </>
      )}
      {/* pendingのみキャンセルボタン表示 */}
      {!past && res.status === 'pending' && (
        <button onClick={() => cancelReservation(res.id)}
          style={{ marginTop: 10, fontSize: 12, color: '#737373', border: '1.5px solid #DBDBDB', background: 'none', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit' }}>
          予約をキャンセルする
        </button>
      )}
      {/* completedのみシェアボタン表示 */}
      {res.status === 'completed' && (
        <ShareButtons salonId={res.salon_id} salonName={res.salons?.name} menuName={res.menus?.name} />
      )}
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA' }}>
      <header className="sp-header" style={{ background: 'white', borderBottom: '1px solid #DBDBDB', padding: '0 32px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link href="/" style={{ fontSize: 20, fontWeight: 700, textDecoration: 'none', ...gradText }}>Salon de beauty</Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="sp-hide" style={{ fontSize: 12, color: '#737373' }}>{user?.email}</span>
          <button onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
            style={{ fontSize: 12, border: '1.5px solid #DBDBDB', background: 'none', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', color: '#262626' }}>
            ログアウト
          </button>
        </div>
      </header>

      <div className="sp-mypage-main" style={{ maxWidth: 640, margin: '0 auto', padding: '24px 32px' }}>
        <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 24, ...gradText }}>My Page</div>

        <div style={{ fontSize: 11, fontWeight: 700, color: '#737373', letterSpacing: '0.1em', marginBottom: 12 }}>進行中の予約</div>
        {activeRes.length === 0 ? (
          <div style={{ background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: 40, textAlign: 'center', color: '#737373', marginBottom: 10 }}>
            進行中の予約はありません
            <div><Link href="/" style={{ fontSize: 12, color: '#E1306C', fontWeight: 700, textDecoration: 'none', marginTop: 8, display: 'inline-block' }}>サロンを探す →</Link></div>
          </div>
        ) : activeRes.map(r => <Card key={r.id} res={r} past={false} />)}

        {pastRes.length > 0 && (
          <>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#737373', letterSpacing: '0.1em', marginBottom: 12, marginTop: 24 }}>過去の予約</div>
            {pastRes.map(r => <Card key={r.id} res={r} past={true} />)}
          </>
        )}

        {/* 退会セクション */}
        <div style={{ marginTop: 48, borderTop: '1px solid #DBDBDB', paddingTop: 32 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#737373', marginBottom: 8 }}>アカウント</div>
          <div style={{ background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: '20px 24px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#262626', marginBottom: 6 }}>退会する</div>
            <div style={{ fontSize: 12, color: '#737373', lineHeight: 1.8, marginBottom: 16 }}>
              退会してもご予約履歴などのデータは保持されます。<br />
              退会後も、同じメールアドレスで新しく登録し直せます（以前の予約履歴などは引き継がれません）。
            </div>
            <button
              onClick={handleWithdraw}
              disabled={withdrawing}
              style={{ fontSize: 12, color: '#C62828', border: '1.5px solid #FFCDD2', background: '#FFEBEE', padding: '8px 20px', borderRadius: 8, cursor: withdrawing ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontWeight: 700, opacity: withdrawing ? 0.6 : 1 }}>
              {withdrawing ? '処理中...' : '退会する'}
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}