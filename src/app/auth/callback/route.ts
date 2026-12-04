import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')

  // ログインがSupabase側で拒否された場合（退会済みでログイン禁止になっている等）
  const errorDescription = requestUrl.searchParams.get('error_description')
  if (errorDescription) {
    const reason = /banned/i.test(errorDescription) ? 'suspended' : 'failed'
    return NextResponse.redirect(new URL(`/auth?login_error=${reason}`, requestUrl.origin))
  }

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          },
        },
      }
    )

    await supabase.auth.exchangeCodeForSession(code)

    // ログイン後のroleに応じてリダイレクト
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: prof } = await supabase.from('profiles').select('role, is_deleted').eq('id', user.id).single()
      if (prof?.is_deleted) {
        await supabase.auth.signOut()
        return NextResponse.redirect(new URL('/auth?login_error=deleted', requestUrl.origin))
      }
      if (prof?.role === 'admin') return NextResponse.redirect(new URL('/admin', requestUrl.origin))
      if (prof?.role === 'salon') return NextResponse.redirect(new URL('/dashboard', requestUrl.origin))
    }
  }

  return NextResponse.redirect(new URL('/', requestUrl.origin))
}