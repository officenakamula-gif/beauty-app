import { supabase } from '@/lib/supabase'

// 退会処理をサーバーに依頼する（記録とログイン禁止はサーバー側で行う）
export const withdrawAccount = async (): Promise<{ ok: boolean; error?: string }> => {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return { ok: false, error: 'ログインが必要です' }
    const res = await fetch('/api/account/withdraw', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${session.access_token}` },
    })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      return { ok: false, error: body?.error }
    }
    return { ok: true }
  } catch (err: any) {
    return { ok: false, error: err?.message }
  }
}

// 管理者による、永久BAN・解除（サーバー側で、管理者かどうかを確認する）
export const adminBanAction = async (
  action: 'ban' | 'unban',
  userId: string,
  reason?: string
): Promise<{ ok: boolean; error?: string }> => {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return { ok: false, error: 'ログインが必要です' }
    const res = await fetch('/api/admin/ban', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
      body: JSON.stringify({ action, userId, reason }),
    })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      return { ok: false, error: body?.error }
    }
    return { ok: true }
  } catch (err: any) {
    return { ok: false, error: err?.message }
  }
}
