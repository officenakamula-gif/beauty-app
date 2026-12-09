'use client'
export const dynamic = 'force-dynamic'
import { confirmDialog, promptDialog } from '@/lib/confirm'
import { notify } from '@/lib/notify'
import { calcPayout } from '@/lib/payout'
import { adminBanAction } from '@/lib/account'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { sendEmail } from '@/lib/email'

const grad = 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)'
const gradText: any = { background: grad, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }
// 'YYYY-MM' から、その月の日本時間での開始・終了（翌月1日0時）を作る
const monthRangeJST = (month: string) => {
  const [year, mon] = month.split('-').map(Number)
  const nextYear = mon === 12 ? year + 1 : year
  const nextMon = mon === 12 ? 1 : mon + 1
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    from: `${year}-${pad(mon)}-01T00:00:00+09:00`,
    to: `${nextYear}-${pad(nextMon)}-01T00:00:00+09:00`,
  }
}

const card: any = { background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: 24, marginBottom: 16 }
const inputStyle: any = { width: '100%', border: '1.5px solid #DBDBDB', borderRadius: 10, padding: '10px 14px', fontSize: 13, fontFamily: 'inherit', outline: 'none', color: '#111', background: '#FAFAFA' }
const labelStyle: any = { fontSize: 12, fontWeight: 700, color: '#737373', display: 'block', marginBottom: 6 }

export default function AdminPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'stats' | 'salons' | 'users' | 'reservations' | 'notify' | 'payouts'>('stats')

  // 統計
  const [stats, setStats] = useState({ salons: 0, users: 0, reservations: 0, pendingRes: 0, pendingSalons: 0 })

  // サロン
  const [salons, setSalons] = useState<any[]>([])
  const [salonSearch, setSalonSearch] = useState('')

  // ユーザー
  const [users, setUsers] = useState<any[]>([])
  const [userSearch, setUserSearch] = useState('')

  // 予約
  const [reservations, setReservations] = useState<any[]>([])
  const [resSearch, setResSearch] = useState('')
  const [resStatus, setResStatus] = useState('all')

  // お知らせ
  const [notifyForm, setNotifyForm] = useState({
    target_type: 'all' as 'all' | 'user' | 'salon' | 'specific',
    target_id: '',
    target_email: '',
    title: '',
    body: '',
  })
  const [notifySending, setNotifySending] = useState(false)

  // 振込管理
  const [payoutData, setPayoutData] = useState<any[]>([])
  const [payoutMonth, setPayoutMonth] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
  const [payoutLoading, setPayoutLoading] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])

  useEffect(() => { init() }, [])

  const init = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth'); return }

    const { data: prof } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (prof?.role !== 'admin') { router.push('/'); return }

    setUser(user)
    await Promise.all([fetchStats(), fetchSalons(), fetchUsers(), fetchReservations(), fetchNotifications()])
    setLoading(false)
  }

  const fetchStats = async () => {
    const [{ count: salonsCount }, { count: usersCount }, { count: resCount }, { count: pendingCount }] = await Promise.all([
      supabase.from('salons').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'user'),
      supabase.from('reservations').select('*', { count: 'exact', head: true }),
      supabase.from('reservations').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    ])
    const { count: pendingSalonsCount } = await supabase.from('salons').select('*', { count: 'exact', head: true }).eq('status', 'pending')
    setStats({
      salons: salonsCount || 0,
      users: usersCount || 0,
      reservations: resCount || 0,
      pendingRes: pendingCount || 0,
      pendingSalons: pendingSalonsCount || 0,
    })
  }

  const fetchSalons = async () => {
    const { data: salonData } = await supabase.from('salons').select('*').order('created_at', { ascending: false })
    if (!salonData) { setSalons([]); return }
    const ownerIds = [...new Set(salonData.map((s: any) => s.owner_id).filter(Boolean))]
    const { data: profileData } = await supabase
      .from('profiles')
      .select('id, username, full_name, representative_name, business_type, salon_phone, phone')
      .in('id', ownerIds)
    const profileMap: Record<string, any> = {}
    for (const p of profileData || []) profileMap[p.id] = p
    setSalons(salonData.map((s: any) => ({ ...s, ownerProfile: profileMap[s.owner_id] || null })))
  }

  const fetchUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').in('role', ['user', 'salon']).order('created_at', { ascending: false })
    setUsers(data || [])
  }

  const fetchReservations = async () => {
    const { data } = await supabase
      .from('reservations')
      .select('id, reserved_at, created_at, status, cancelled_by, payment_status, notes, user_id, salon_id, salons(name), menus(name, price), stylists(name)')
      .order('reserved_at', { ascending: false })
      .limit(300)
    setReservations(data || [])
  }

  const fetchNotifications = async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(30)
    setNotifications(data || [])
  }

  const toggleSalonActive = async (salonId: string, current: boolean) => {
    await supabase.from('salons').update({ is_active: !current }).eq('id', salonId)
    setSalons(salons.map(s => s.id === salonId ? { ...s, is_active: !current } : s))
  }

  // 永久BAN（ログイン禁止・全端末のログアウト・同じメールアドレスでの再登録の拒否）
  const banUser = async (u: any) => {
    const label = u.full_name || u.username || 'このアカウント'
    const reason = await promptDialog(`「${label}」を永久BANします\n規約違反の理由を入力してください（記録として保存されます。本人には送信されません）`, {
      confirmLabel: '次へ', danger: true, placeholder: '例：スパム目的の掲載申請を繰り返したため',
    })
    if (reason === null) return
    if (!reason.trim()) { notify('BANの理由を入力してください', 'error'); return }
    const ok = await confirmDialog(`本当に永久BANしますか？\n\n・ログインできなくなり、全端末からログアウトされます\n・同じメールアドレスでの再登録もできなくなります\n・サロンの場合は、掲載が非公開になります\n・解除できるのは管理者のみです`, { confirmLabel: '永久BANする', danger: true })
    if (!ok) return
    const result = await adminBanAction('ban', u.id, reason.trim())
    if (!result.ok) { notify('BANに失敗しました。' + (result.error ? '\n' + result.error : ''), 'error'); return }
    notify('永久BANしました', 'success')
    await Promise.all([fetchUsers(), fetchSalons()])
  }

  const unbanUser = async (u: any) => {
    const label = u.full_name || u.username || 'このアカウント'
    const ok = await confirmDialog(`「${label}」のBANを解除しますか？\n\n・再びログインでき、同じメールアドレスで登録もできるようになります\n・サロンの掲載は、非公開のままです（必要なら、サロン一覧から再度承認してください）`, { confirmLabel: '解除する' })
    if (!ok) return
    const result = await adminBanAction('unban', u.id)
    if (!result.ok) { notify('解除に失敗しました。' + (result.error ? '\n' + result.error : ''), 'error'); return }
    notify('BANを解除しました', 'success')
    await Promise.all([fetchUsers(), fetchSalons()])
  }

  const approveSalon = async (salonId: string, ownerId: string, ownerEmail: string, salonName: string) => {
    if (!await confirmDialog(`「${salonName}」を承認して掲載しますか？`, { confirmLabel: '承認する', danger: false })) return
    await supabase.from('salons').update({ is_active: true, status: 'active' }).eq('id', salonId)
    setSalons(salons.map(s => s.id === salonId ? { ...s, is_active: true, status: 'active' } : s))
    // 承認メール送信
    await sendEmail(ownerEmail,
      '【Salon de beauty】サロン掲載が承認されました',
      `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;">
        <div style="background:linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB);padding:20px;text-align:center;">
          <h1 style="color:white;margin:0;font-size:20px;">Salon de beauty</h1>
        </div>
        <div style="padding:24px;">
          <p style="font-size:18px;font-weight:bold;color:#2E7D32;">✅ サロン掲載が承認されました！</p>
          <p>「${salonName}」の掲載申請が承認されました。</p>
          <p>ダッシュボードからサロン情報・メニュー・スタイリストを入力して、ユーザーへのアピールを始めましょう！</p>
          <a href="${process.env.NEXT_PUBLIC_SITE_URL}/dashboard"
            style="display:block;background:linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB);color:white;text-align:center;padding:12px;border-radius:8px;text-decoration:none;font-weight:bold;margin-top:16px;">
            ダッシュボードを開く
          </a>
        </div>
      </div>`
    )
    notify('承認しました。サロンオーナーに通知メールを送信しました。')
  }

  const rejectSalon = async (salonId: string, ownerEmail: string, salonName: string) => {
    const reason = await promptDialog('サロン掲載を却下します\n却下理由を入力してください（オーナーへのメールに記載されます）', { confirmLabel: '却下する', danger: true, placeholder: '例：住所や営業内容が確認できませんでした' })
    if (reason === null) return
    await supabase.from('salons').update({ is_active: false, status: 'rejected' }).eq('id', salonId)
    setSalons(salons.map(s => s.id === salonId ? { ...s, is_active: false, status: 'rejected' } : s))
    await sendEmail(ownerEmail,
      '【Salon de beauty】サロン掲載申請について',
      `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;">
        <div style="background:linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB);padding:20px;text-align:center;">
          <h1 style="color:white;margin:0;font-size:20px;">Salon de beauty</h1>
        </div>
        <div style="padding:24px;">
          <p style="font-size:16px;font-weight:bold;color:#C62828;">サロン掲載申請の審査結果</p>
          <p>「${salonName}」の掲載申請について、今回は審査を通過できませんでした。</p>
          ${reason ? `<div style="background:#FFF8E1;border-radius:8px;padding:12px;margin:12px 0;"><strong>理由：</strong>${reason}</div>` : ''}
          <p>内容を修正の上、再度ご申請いただけます。</p>
        </div>
      </div>`
    )
    notify('却下しました。サロンオーナーに通知メールを送信しました。')
  }

  // 月を素早く切り替えたとき、古い取得結果が新しい結果を上書きしないようにする
  const payoutReqId = useRef(0)

  const fetchPayouts = async (month: string) => {
    const reqId = ++payoutReqId.current
    setPayoutLoading(true)
    const { from, to } = monthRangeJST(month)

    // 予約日（施術日）が対象月で、完了になっていて、オンライン決済済み（運営が代金を受領した）の予約を取得
    // 現地払いの予約は、サロンが直接受け取っているため、振込の対象に含めない
    const { data: resData } = await supabase
      .from('reservations')
      .select('*, salons(id, name, phone), menus(price)')
      .eq('status', 'completed')
      .eq('payment_status', 'captured')
      .gte('reserved_at', from)
      .lt('reserved_at', to)

    if (reqId !== payoutReqId.current) return
    if (!resData) { setPayoutData([]); setPayoutLoading(false); return }

    // 振込先口座は別テーブルから取得（管理者のみ閲覧可）
    const payoutSalonIds = [...new Set(resData.map((r: any) => r.salon_id))]
    const { data: banks } = payoutSalonIds.length
      ? await supabase.from('salon_bank_accounts').select('*').in('salon_id', payoutSalonIds)
      : { data: [] as any[] }
    const bankMap: Record<string, any> = {}
    if (reqId !== payoutReqId.current) return
    for (const b of banks || []) bankMap[b.salon_id] = b
    for (const res of resData as any[]) {
      if (res.salons) res.salons = { ...res.salons, ...(bankMap[res.salon_id] || {}) }
    }

    // サロンごとに集計
    const salonMap: Record<string, any> = {}
    for (const res of resData) {
      const salonId = res.salon_id
      if (!salonMap[salonId]) {
        salonMap[salonId] = {
          salon: res.salons,
          reservations: [],
          totalAmount: 0,
          unpaidAmount: 0,
        }
      }
      const price = res.menus?.price || 0
      salonMap[salonId].reservations.push(res)
      salonMap[salonId].totalAmount += price
      if (!res.is_paid_out) salonMap[salonId].unpaidAmount += price
    }
    setPayoutData(Object.values(salonMap))
    setPayoutLoading(false)
  }

  const markAsPaidOut = async (salonId: string, month: string) => {
    if (!await confirmDialog('この月の振込を完了済みにしますか？')) return
    const { from, to } = monthRangeJST(month)

    await supabase
      .from('reservations')
      .update({ is_paid_out: true })
      .eq('salon_id', salonId)
      .eq('status', 'completed')
      .eq('payment_status', 'captured')
      .gte('reserved_at', from)
      .lt('reserved_at', to)
      .eq('is_paid_out', false)

    await fetchPayouts(month)
    notify('振込済みにしました')
  }

  const sendNotification = async () => {
    if (!notifyForm.title || !notifyForm.body) { notify('タイトルと本文を入力してください'); return }
    setNotifySending(true)

    try {
      // notificationsテーブルに保存
      await supabase.from('notifications').insert({
        target_type: notifyForm.target_type,
        target_id: notifyForm.target_type === 'specific' ? notifyForm.target_id || null : null,
        title: notifyForm.title,
        body: notifyForm.body,
      })

      // メール送信
      const subject = `【Salon de beauty】${notifyForm.title}`
      const html = `
        <div style="font-family:sans-serif;max-width:500px;margin:0 auto;">
          <div style="background:linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB);padding:20px;text-align:center;">
            <h1 style="color:white;margin:0;font-size:20px;">Salon de beauty</h1>
          </div>
          <div style="padding:24px;">
            <h2 style="font-size:16px;color:#111;margin-bottom:12px;">${notifyForm.title}</h2>
            <div style="font-size:14px;color:#444;line-height:1.8;white-space:pre-wrap;">${notifyForm.body}</div>
            <hr style="margin:24px 0;border:none;border-top:1px solid #DBDBDB;" />
            <p style="font-size:11px;color:#9ca3af;">Salon de beauty 運営事務局</p>
          </div>
        </div>
      `

      // 送信結果（成功・失敗の件数）を集計して知らせる
      const sendBulk = async (emails: string[]) => {
        let ok = 0
        for (const email of emails) {
          if (await sendEmail(email, subject, html)) ok++
        }
        const ng = emails.length - ok
        if (ng === 0) notify(`${ok}件送信しました`, 'success')
        else notify(`${ok}件送信、${ng}件は送信に失敗しました。\n送信元の設定（独自ドメイン）が未完了の場合、一部の宛先に届かないことがあります。`, 'error')
        return ng === 0
      }

      let allOk = true
      if (notifyForm.target_type === 'all') {
        // 全ユーザー・全サロンにメール
        allOk = await sendBulk(users.filter(u => !u.is_deleted).map(u => u.username).filter(Boolean))
      } else if (notifyForm.target_type === 'user') {
        allOk = await sendBulk(users.filter(u => u.role === 'user' && !u.is_deleted).map(u => u.username).filter(Boolean))
      } else if (notifyForm.target_type === 'salon') {
        allOk = await sendBulk(users.filter(u => u.role === 'salon' && !u.is_deleted).map(u => u.username).filter(Boolean))
      } else if (notifyForm.target_type === 'specific') {
        if (!notifyForm.target_email) { notify('送信先メールアドレスを入力してください'); setNotifySending(false); return }
        allOk = await sendBulk([notifyForm.target_email])
      }

      if (allOk) setNotifyForm({ target_type: 'all', target_id: '', target_email: '', title: '', body: '' })
      await fetchNotifications()

    } catch (err: any) {
      notify('エラー: ' + err.message)
    }
    setNotifySending(false)
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontSize: 13, color: '#737373' }}>読み込み中...</div>
    </div>
  )

  const tabList = [
    { key: 'stats', label: '統計' },
    { key: 'salons', label: `サロン（${stats.salons}）` },
    { key: 'users', label: `ユーザー（${stats.users}）` },
    { key: 'reservations', label: `予約（${stats.reservations}）` },
    { key: 'payouts', label: '振込管理' },
    { key: 'notify', label: 'お知らせ送信' },
  ]

  const filteredSalons = salons.filter(s =>
    !salonSearch || s.name?.includes(salonSearch) || s.area?.includes(salonSearch)
  )
  const filteredUsers = users.filter(u =>
    !userSearch || u.username?.includes(userSearch) || u.full_name?.includes(userSearch)
  )

  const userMap: Record<string, any> = {}
  for (const u of users) userMap[u.id] = u
  const RES_STATUS: Record<string, { label: string; bg: string; color: string }> = {
    pending: { label: '承認待ち', bg: '#FFF8E1', color: '#F57F17' },
    confirmed: { label: '確定', bg: '#E8F5E9', color: '#2E7D32' },
    completed: { label: '完了', bg: '#E3F2FD', color: '#1565C0' },
    cancelled: { label: 'キャンセル', bg: '#F5F5F5', color: '#737373' },
    expired: { label: 'タイムアウト', bg: '#F5F5F5', color: '#737373' },
  }
  const PAY_STATUS: Record<string, string> = { authorized: '仮押さえ', captured: '決済済み', released: '解除済み', refunded: '返金済み' }
  const filteredReservations = reservations.filter(r => {
    if (resStatus !== 'all' && r.status !== resStatus) return false
    if (!resSearch) return true
    const cu = userMap[r.user_id]
    return [cu?.full_name, cu?.username, r.salons?.name, r.menus?.name].some((v: any) => v?.includes(resSearch))
  })

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA' }}>

      {/* Header */}
      <header style={{ background: 'white', borderBottom: '1px solid #DBDBDB', padding: '0 32px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/" style={{ fontSize: 18, fontWeight: 700, textDecoration: 'none', ...gradText }}>Salon de beauty</Link>
          <span style={{ fontSize: 11, fontWeight: 700, background: '#FFEBEE', color: '#C62828', padding: '2px 10px', borderRadius: 100 }}>管理者</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: '#737373' }}>{user?.email}</span>
          <button onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
            style={{ fontSize: 12, border: '1.5px solid #DBDBDB', background: 'none', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', color: '#262626' }}>
            ログアウト
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div style={{ background: 'white', borderBottom: '1px solid #DBDBDB', padding: '0 32px', display: 'flex' }}>
        {tabList.map(t => (
          <button key={t.key} onClick={() => setTab(t.key as any)}
            style={{ padding: '12px 20px', fontSize: 12, fontWeight: 700, border: 'none', borderBottom: tab === t.key ? '2px solid #E1306C' : '2px solid transparent', background: 'none', cursor: 'pointer', color: tab === t.key ? '#111' : '#737373', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 32px' }}>

        {/* ── 統計タブ ── */}
        {tab === 'stats' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, marginBottom: 24 }}>
              {[
                { label: '掲載サロン数', value: stats.salons, color: '#833AB4' },
                { label: '登録ユーザー数', value: stats.users, color: '#E1306C' },
                { label: '総予約数', value: stats.reservations, color: '#F77737' },
                { label: '審査待ちサロン', value: stats.pendingSalons, color: '#F57F17' },
                { label: '承認待ち予約', value: stats.pendingRes, color: '#FB8C00' },
              ].map(s => (
                <div key={s.label} style={{ background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: '20px 16px', textAlign: 'center' }}>
                  <div style={{ fontSize: 11, color: '#737373', marginBottom: 8 }}>{s.label}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>

            <div style={card}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#737373', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #DBDBDB' }}>最近のお知らせ送信履歴</div>
              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#737373', fontSize: 13, padding: '20px 0' }}>送信履歴はありません</div>
              ) : notifications.slice(0, 5).map(n => (
                <div key={n.id} style={{ padding: '10px 0', borderBottom: '1px solid #F2F2F2' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: '#F3E5F5', color: '#6A1B9A', marginRight: 8 }}>
                        {n.target_type === 'all' ? '全員' : n.target_type === 'user' ? 'ユーザー' : n.target_type === 'salon' ? 'サロン' : '個別'}
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#111' }}>{n.title}</span>
                    </div>
                    <span style={{ fontSize: 11, color: '#737373' }}>{new Date(n.created_at).toLocaleDateString('ja-JP')}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#737373', marginTop: 4, paddingLeft: 4 }}>{n.body.slice(0, 60)}{n.body.length > 60 ? '...' : ''}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── サロン管理タブ ── */}
        {tab === 'salons' && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <input value={salonSearch} onChange={e => setSalonSearch(e.target.value)}
                placeholder="サロン名・エリアで検索"
                style={{ ...inputStyle, maxWidth: 320 }} />
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#737373', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #DBDBDB' }}>
                サロン一覧（{filteredSalons.length}件）
              </div>
              {filteredSalons.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#737373', fontSize: 13, padding: '20px 0' }}>サロンがありません</div>
              ) : filteredSalons.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #F2F2F2' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#111' }}>{s.name}</span>
                      {s.status === 'pending' ? (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: '#FFF8E1', color: '#F57F17' }}>審査待ち</span>
                      ) : s.status === 'rejected' ? (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: '#FFEBEE', color: '#C62828' }}>却下</span>
                      ) : (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: s.is_active ? '#E8F5E9' : '#F5F5F5', color: s.is_active ? '#2E7D32' : '#737373' }}>
                          {s.is_active ? '掲載中' : '停止中'}
                        </span>
                      )}
                    </div>
                    <table style={{ fontSize: 11, borderCollapse: 'collapse' as const, marginBottom: 4 }}>
                      <tbody>
                        <tr>
                          <td style={{ color: '#BDBDBD', paddingRight: 12, paddingBottom: 2, whiteSpace: 'nowrap' as const }}>担当者</td>
                          <td style={{ color: '#111', paddingBottom: 2 }}>{s.ownerProfile?.representative_name || s.ownerProfile?.full_name || '未入力'}</td>
                        </tr>
                        <tr>
                          <td style={{ color: '#BDBDBD', paddingRight: 12, paddingBottom: 2 }}>区分</td>
                          <td style={{ color: '#111', paddingBottom: 2 }}>{s.ownerProfile?.business_type === 'corporate' ? '法人' : s.ownerProfile?.business_type === 'individual' ? '個人' : '未入力'}</td>
                        </tr>
                        <tr>
                          <td style={{ color: '#BDBDBD', paddingRight: 12, paddingBottom: 2 }}>サロンTEL</td>
                          <td style={{ paddingBottom: 2 }}>
                            {s.ownerProfile?.salon_phone || s.phone
                              ? <a href={`tel:${s.ownerProfile?.salon_phone || s.phone}`} style={{ color: '#E1306C', fontWeight: 700, textDecoration: 'none' }}>{s.ownerProfile?.salon_phone || s.phone}</a>
                              : <span style={{ color: '#BDBDBD' }}>未入力</span>}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ color: '#BDBDBD', paddingRight: 12, paddingBottom: 2 }}>メール</td>
                          <td style={{ color: '#111', paddingBottom: 2 }}>{s.ownerProfile?.username || '不明'}</td>
                        </tr>
                        {(s.area || s.address) && (
                          <tr>
                            <td style={{ color: '#BDBDBD', paddingRight: 12, paddingBottom: 2 }}>住所</td>
                            <td style={{ color: '#111', paddingBottom: 2 }}>{[s.genre, s.area, s.address].filter(Boolean).join('　')}</td>
                          </tr>
                        )}
                        <tr>
                          <td style={{ color: '#BDBDBD', paddingRight: 12 }}>登録日</td>
                          <td style={{ color: '#BDBDBD' }}>{new Date(s.created_at).toLocaleDateString('ja-JP')}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0, marginLeft: 12, flexWrap: 'wrap' as const, justifyContent: 'flex-end' }}>
                    {s.status === 'pending' ? (
                      <>
                        <button onClick={() => approveSalon(s.id, s.owner_id, s.ownerProfile?.username || '', s.name)}
                          style={{ fontSize: 11, fontWeight: 700, border: '1.5px solid #A5D6A7', background: '#E8F5E9', color: '#2E7D32', padding: '5px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit' }}>
                          承認する
                        </button>
                        <button onClick={() => rejectSalon(s.id, s.ownerProfile?.username || '', s.name)}
                          style={{ fontSize: 11, fontWeight: 700, border: '1.5px solid #FFCDD2', background: '#FFEBEE', color: '#C62828', padding: '5px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit' }}>
                          却下
                        </button>
                      </>
                    ) : (
                      <>
                        <Link href={`/salons/${s.id}`} target="_blank"
                          style={{ fontSize: 11, border: '1.5px solid #DBDBDB', background: 'none', padding: '5px 12px', borderRadius: 8, cursor: 'pointer', color: '#262626', textDecoration: 'none', fontWeight: 700 }}>
                          表示
                        </Link>
                        <button onClick={() => toggleSalonActive(s.id, s.is_active)}
                          style={{ fontSize: 11, fontWeight: 700, border: s.is_active ? '1.5px solid #FFCDD2' : '1.5px solid #A5D6A7', background: s.is_active ? '#FFEBEE' : '#E8F5E9', color: s.is_active ? '#C62828' : '#2E7D32', padding: '5px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit' }}>
                          {s.is_active ? '掲載停止' : '掲載再開'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── ユーザー管理タブ ── */}
        {tab === 'users' && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <input value={userSearch} onChange={e => setUserSearch(e.target.value)}
                placeholder="メールアドレス・氏名で検索"
                style={{ ...inputStyle, maxWidth: 320 }} />
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#737373', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #DBDBDB' }}>
                アカウント一覧（{filteredUsers.length}件：ユーザー {filteredUsers.filter(u => u.role === 'user').length}・サロン {filteredUsers.filter(u => u.role === 'salon').length}）
              </div>
              {filteredUsers.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#737373', fontSize: 13, padding: '20px 0' }}>ユーザーがいません</div>
              ) : filteredUsers.map(u => (
                <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #F2F2F2' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      {u.full_name && <span style={{ fontSize: 13, fontWeight: 700, color: '#111' }}>{u.full_name}</span>}
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: u.role === 'salon' ? '#F3E5F5' : '#E3F2FD', color: u.role === 'salon' ? '#6A1B9A' : '#1565C0' }}>
                        {u.role === 'salon' ? 'サロン' : 'ユーザー'}
                      </span>
                      {u.is_deleted && (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: '#FFEBEE', color: '#C62828' }}>退会済み</span>
                      )}
                      {u.is_banned && (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: '#C62828', color: 'white' }}>永久BAN</span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: '#737373' }}>{u.username}</div>
                    {u.phone && <div style={{ fontSize: 11, color: '#737373' }}>{u.phone}</div>}
                    <div style={{ fontSize: 10, color: '#BDBDBD' }}>登録：{new Date(u.created_at).toLocaleDateString('ja-JP')}</div>
                    {u.is_banned && (
                      <div style={{ fontSize: 11, color: '#C62828', marginTop: 2 }}>
                        BAN理由：{u.ban_reason || '（未記入）'}
                        {u.banned_at && `（${new Date(u.banned_at).toLocaleDateString('ja-JP')}）`}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setNotifyForm({ ...notifyForm, target_type: 'specific', target_email: u.username, title: '', body: '' })
                      setTab('notify')
                    }}
                    style={{ fontSize: 11, fontWeight: 700, border: '1.5px solid #DBDBDB', background: 'none', padding: '5px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', color: '#262626', flexShrink: 0 }}>
                    メール送信
                  </button>
                  {u.is_banned ? (
                    <button onClick={() => unbanUser(u)}
                      style={{ fontSize: 11, fontWeight: 700, border: '1.5px solid #DBDBDB', background: 'none', padding: '5px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', color: '#262626', flexShrink: 0, marginLeft: 6 }}>
                      BAN解除
                    </button>
                  ) : (
                    <button onClick={() => banUser(u)}
                      style={{ fontSize: 11, fontWeight: 700, border: '1.5px solid #FFCDD2', background: '#FFEBEE', padding: '5px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', color: '#C62828', flexShrink: 0, marginLeft: 6 }}>
                      永久BAN
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── お知らせ送信タブ ── */}

        {/* ── 振込管理タブ ── */}
        {tab === 'reservations' && (
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              <input value={resSearch} onChange={e => setResSearch(e.target.value)}
                placeholder="顧客名・メールアドレス・サロン名・メニューで検索"
                style={{ ...inputStyle, maxWidth: 360 }} />
              <select value={resStatus} onChange={e => setResStatus(e.target.value)} style={{ ...inputStyle, maxWidth: 160 }}>
                <option value="all">すべての状態</option>
                {Object.entries(RES_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <button onClick={fetchReservations}
                style={{ fontSize: 12, fontWeight: 700, border: '1.5px solid #DBDBDB', background: 'none', padding: '8px 16px', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', color: '#262626' }}>
                最新の情報に更新
              </button>
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#737373', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #DBDBDB' }}>
                予約一覧（{filteredReservations.length}件）※ 予約日時が新しい順・最大300件
              </div>
              {filteredReservations.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#737373', fontSize: 13, padding: '20px 0' }}>予約がありません</div>
              ) : filteredReservations.map(r => {
                const cu = userMap[r.user_id]
                const st = RES_STATUS[r.status] || { label: r.status || '不明', bg: '#F5F5F5', color: '#737373' }
                return (
                  <div key={r.id} style={{ padding: '12px 0', borderBottom: '1px solid #F2F2F2' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#111' }}>
                        {new Date(r.reserved_at).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: st.bg, color: st.color }}>{st.label}</span>
                      {r.status === 'cancelled' && r.cancelled_by && (
                        <span style={{ fontSize: 10, color: '#737373' }}>（{r.cancelled_by === 'user' ? '利用者' : r.cancelled_by === 'salon' ? 'サロン' : r.cancelled_by}によるキャンセル）</span>
                      )}
                      {r.payment_status && PAY_STATUS[r.payment_status] && (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: '#F3E5F5', color: '#6A1B9A' }}>{PAY_STATUS[r.payment_status]}</span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#262626' }}>
                      {r.salons?.name || '（サロン不明）'}　／　{r.menus?.name || '（メニュー不明）'}
                      {r.menus?.price != null && `（¥${Number(r.menus.price).toLocaleString()}）`}
                      {r.stylists?.name && `　担当：${r.stylists.name}`}
                    </div>
                    <div style={{ fontSize: 11, color: '#737373', marginTop: 2 }}>
                      顧客：{cu?.full_name || '（氏名未登録）'}　{cu?.username || ''}{cu?.phone ? `　${cu.phone}` : ''}{cu?.is_deleted ? '　【退会済み】' : ''}
                    </div>
                    {r.notes && <div style={{ fontSize: 11, color: '#737373', marginTop: 2 }}>備考：{r.notes}</div>}
                    <div style={{ fontSize: 10, color: '#BDBDBD', marginTop: 2 }}>申請：{new Date(r.created_at).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })}</div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {tab === 'payouts' && (
          <div>
            {/* 月選択 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <input
                type="month"
                value={payoutMonth}
                onChange={e => { setPayoutMonth(e.target.value); fetchPayouts(e.target.value) }}
                style={{ border: '1.5px solid #DBDBDB', borderRadius: 10, padding: '8px 14px', fontSize: 13, fontFamily: 'inherit', outline: 'none', color: '#111', background: '#FAFAFA' }}
              />
              <button onClick={() => fetchPayouts(payoutMonth)}
                style={{ background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)', color: 'white', border: 'none', padding: '8px 20px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                表示
              </button>
            </div>

            {payoutLoading ? (
              <div style={{ textAlign: 'center', color: '#737373', padding: '40px 0', fontSize: 13 }}>読み込み中...</div>
            ) : payoutData.length === 0 ? (
              <div style={{ background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: 40, textAlign: 'center', color: '#737373', fontSize: 13 }}>
                {payoutMonth} の精算対象（オンライン決済済みの完了予約）はありません
              </div>
            ) : payoutData.map((item: any) => {
              const { fee, transferFee, payout } = calcPayout(item.unpaidAmount)
              const allPaid = item.unpaidAmount === 0
              return (
                <div key={item.salon?.id} style={{ background: 'white', borderRadius: 16, border: `1px solid ${allPaid ? '#DBDBDB' : '#E1306C33'}`, padding: 24, marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 16, fontWeight: 700, color: '#111' }}>{item.salon?.name}</span>
                        {allPaid ? (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 10px', borderRadius: 100, background: '#E8F5E9', color: '#2E7D32' }}>振込済み</span>
                        ) : (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 10px', borderRadius: 100, background: '#FFF8E1', color: '#F57F17' }}>振込待ち</span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#737373' }}>完了（決済済み）件数：{item.reservations.length}件　月間売上：¥{item.totalAmount.toLocaleString()}</div>
                    </div>
                    {!allPaid && (
                      <button onClick={() => markAsPaidOut(item.salon?.id, payoutMonth)}
                        style={{ background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)', color: 'white', border: 'none', padding: '8px 18px', borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>
                        振込済みにする
                      </button>
                    )}
                  </div>

                  {/* 振込計算 */}
                  {!allPaid && (
                    <div style={{ background: '#FAFAFA', borderRadius: 10, padding: '14px 16px', marginBottom: 16, fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #F2F2F2' }}>
                        <span style={{ color: '#737373' }}>未振込売上</span>
                        <span style={{ fontWeight: 700, color: '#111' }}>¥{item.unpaidAmount.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #F2F2F2' }}>
                        <span style={{ color: '#737373' }}>手数料（5%）</span>
                        <span style={{ color: '#C62828' }}>-¥{fee.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #F2F2F2' }}>
                        <span style={{ color: '#737373' }}>振込手数料（サロン負担）</span>
                        <span style={{ color: '#C62828' }}>-¥{transferFee.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0 4px' }}>
                        <span style={{ fontWeight: 700, color: '#111' }}>振込額</span>
                        <span style={{ fontSize: 18, fontWeight: 700, background: 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>¥{payout.toLocaleString()}</span>
                      </div>
                    </div>
                  )}

                  {/* 口座情報 */}
                  <div style={{ fontSize: 12, color: '#737373', lineHeight: 1.9 }}>
                    {item.salon?.bank_name ? (
                      <>
                        <span style={{ fontWeight: 700, color: '#262626' }}>振込先：</span>
                        {item.salon.bank_name}　{item.salon.bank_branch}　
                        {item.salon.bank_account_type === 'savings' ? '普通' : item.salon.bank_account_type === 'checking' ? '当座' : item.salon.bank_account_type}　
                        {item.salon.bank_account_number}　{item.salon.bank_account_name}
                      </>
                    ) : (
                      <span style={{ color: '#BDBDBD' }}>口座情報未登録</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {tab === 'notify' && (
          <div>
            <div style={card}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#737373', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #DBDBDB' }}>お知らせ・メール送信</div>

              {/* 送信対象 */}
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>送信対象</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
                  {[
                    { key: 'all', label: '全員' },
                    { key: 'user', label: 'ユーザー全員' },
                    { key: 'salon', label: 'サロン全員' },
                    { key: 'specific', label: '個別指定' },
                  ].map(t => (
                    <button key={t.key} onClick={() => setNotifyForm({ ...notifyForm, target_type: t.key as any })}
                      style={{ padding: '7px 16px', fontSize: 12, fontWeight: 700, border: notifyForm.target_type === t.key ? 'none' : '1.5px solid #DBDBDB', borderRadius: 100, background: notifyForm.target_type === t.key ? grad : 'white', color: notifyForm.target_type === t.key ? 'white' : '#737373', cursor: 'pointer', fontFamily: 'inherit' }}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 個別指定の場合 */}
              {notifyForm.target_type === 'specific' && (
                <div style={{ marginBottom: 16 }}>
                  <label style={labelStyle}>送信先メールアドレス</label>
                  <input
                    type="email"
                    value={notifyForm.target_email}
                    onChange={e => setNotifyForm({ ...notifyForm, target_email: e.target.value })}
                    placeholder="example@email.com"
                    style={inputStyle}
                  />
                </div>
              )}

              {/* タイトル */}
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>タイトル</label>
                <input
                  value={notifyForm.title}
                  onChange={e => setNotifyForm({ ...notifyForm, title: e.target.value })}
                  placeholder="例：重要なお知らせ"
                  style={inputStyle}
                />
              </div>

              {/* 本文 */}
              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>本文</label>
                <textarea
                  value={notifyForm.body}
                  onChange={e => setNotifyForm({ ...notifyForm, body: e.target.value })}
                  placeholder="本文を入力してください..."
                  rows={8}
                  style={{ ...inputStyle, resize: 'vertical' as const, lineHeight: 1.8 }}
                />
              </div>

              {/* 送信件数プレビュー */}
              <div style={{ marginBottom: 16, fontSize: 12, color: '#737373' }}>
                {notifyForm.target_type === 'all' && `送信対象：${users.filter(u => !u.is_deleted).length}件`}
                {notifyForm.target_type === 'user' && `送信対象：${users.filter(u => u.role === 'user' && !u.is_deleted).length}件`}
                {notifyForm.target_type === 'salon' && `送信対象：${users.filter(u => u.role === 'salon' && !u.is_deleted).length}件`}
                {notifyForm.target_type === 'specific' && notifyForm.target_email && `送信対象：${notifyForm.target_email}`}
              </div>

              <button onClick={sendNotification} disabled={notifySending}
                style={{ width: '100%', background: grad, color: 'white', border: 'none', padding: 13, borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: notifySending ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: notifySending ? 0.6 : 1 }}>
                {notifySending ? '送信中...' : '送信する'}
              </button>
            </div>

            {/* 送信履歴 */}
            <div style={card}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#737373', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #DBDBDB' }}>送信履歴（直近30件）</div>
              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#737373', fontSize: 13, padding: '20px 0' }}>送信履歴はありません</div>
              ) : notifications.map(n => (
                <div key={n.id} style={{ padding: '12px 0', borderBottom: '1px solid #F2F2F2' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: '#F3E5F5', color: '#6A1B9A' }}>
                        {n.target_type === 'all' ? '全員' : n.target_type === 'user' ? 'ユーザー' : n.target_type === 'salon' ? 'サロン' : '個別'}
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#111' }}>{n.title}</span>
                    </div>
                    <span style={{ fontSize: 11, color: '#737373', flexShrink: 0, marginLeft: 12 }}>{new Date(n.created_at).toLocaleString('ja-JP')}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#737373', lineHeight: 1.7, paddingLeft: 4, whiteSpace: 'pre-wrap' as const }}>
                    {n.body.slice(0, 100)}{n.body.length > 100 ? '...' : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}