-- 退会済みのアカウントを、Supabase Auth 側でログイン禁止にする（Supabase SQLエディタで実行）
-- 背景: 退会は profiles.is_deleted の印だけで、Auth側のユーザーは有効なままだった。
--       コード修正（PR）以降の退会は、サーバー側で自動的にログイン禁止になる。
--       このSQLは、それ以前に退会したアカウントを、まとめてログイン禁止にする。
-- 管理者（role = 'admin'）は対象外。

-- 実行前に、対象の件数を確認する
SELECT count(*) AS 対象件数
FROM auth.users u
JOIN public.profiles p ON p.id = u.id
WHERE p.is_deleted IS TRUE AND COALESCE(p.role, '') <> 'admin'
  AND (u.banned_until IS NULL OR u.banned_until < now());

UPDATE auth.users u
SET banned_until = now() + interval '100 years'
FROM public.profiles p
WHERE p.id = u.id
  AND p.is_deleted IS TRUE
  AND COALESCE(p.role, '') <> 'admin'
  AND (u.banned_until IS NULL OR u.banned_until < now());

-- 解除する場合（誤って退会したアカウントを戻すとき）:
-- UPDATE auth.users SET banned_until = NULL WHERE id = '<ユーザーID>';
-- UPDATE public.profiles SET is_deleted = false, deleted_at = NULL WHERE id = '<ユーザーID>';
