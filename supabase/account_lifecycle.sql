-- 退会・再入会・永久BANの仕組み（Supabase SQLエディタで実行）
-- 冪等（何度実行しても同じ結果）。現在のコードと互換なので、コードのマージより「先に」実行してよい。
--
-- 方針
--  【退会】 Authのユーザーは削除せず（予約履歴・売上の記録を守るため）、次のように「匿名化して凍結」する。
--          ・ログイン用のメールアドレスを、匿名のもの（deleted+<id>@deleted.invalid）に付け替える
--            → 元のメールアドレスが解放され、同じアドレスで新しく登録（再入会）できる
--          ・元のメールアドレスは withdrawn_accounts に、トラブル対応・不正防止のために別に保管する
--          ・ログインを禁止し（banned_until）、Googleなどの連携とログイン状態を破棄する
--          ・旧アカウントの予約履歴などは、旧アカウントに残る（再入会後の新アカウントには引き継がない）
--  【永久BAN】 メールアドレスは付け替えず、ログインを禁止し、banned_emails にメールアドレスを登録する。
--          ・同じメールアドレス（+タグ、Gmailのドット違いを含む）での新規登録は、DBのトリガーで拒否する
--          ・解除は管理者のみ（unban_account）。履歴は moderation_log に残る。

BEGIN;

-- ============================================================
-- 1) 列とテーブル
-- ============================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_banned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS banned_at timestamptz,
  ADD COLUMN IF NOT EXISTS ban_reason text;

CREATE TABLE IF NOT EXISTS public.banned_emails (
  normalized_email text PRIMARY KEY,
  original_email text NOT NULL,
  user_id uuid,
  reason text,
  banned_by uuid,
  banned_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.withdrawn_accounts (
  user_id uuid PRIMARY KEY,
  original_email text NOT NULL,
  withdrawn_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.moderation_log (
  id bigserial PRIMARY KEY,
  user_id uuid,
  action text NOT NULL,          -- 'withdraw' | 'ban' | 'unban'
  reason text,
  actor uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 管理者だけが読める（書き込みはサーバー処理＝service_roleのみ）
ALTER TABLE public.banned_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawn_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.banned_emails, public.withdrawn_accounts, public.moderation_log FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.moderation_log_id_seq FROM anon, authenticated;
GRANT SELECT ON public.banned_emails, public.withdrawn_accounts, public.moderation_log TO authenticated;

DROP POLICY IF EXISTS admin_select_banned_emails ON public.banned_emails;
CREATE POLICY admin_select_banned_emails ON public.banned_emails FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS admin_select_withdrawn_accounts ON public.withdrawn_accounts;
CREATE POLICY admin_select_withdrawn_accounts ON public.withdrawn_accounts FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS admin_select_moderation_log ON public.moderation_log;
CREATE POLICY admin_select_moderation_log ON public.moderation_log FOR SELECT USING (public.is_admin());

-- ============================================================
-- 2) メールアドレスの正規化（BANの回避を減らす）
--    小文字化、+タグの除去、Gmailのドット除去。
-- ============================================================
CREATE OR REPLACE FUNCTION public.normalize_email(e text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN split_part(lower(trim(e)), '@', 2) IN ('gmail.com', 'googlemail.com')
      THEN replace(split_part(split_part(lower(trim(e)), '@', 1), '+', 1), '.', '') || '@gmail.com'
    ELSE split_part(split_part(lower(trim(e)), '@', 1), '+', 1) || '@' || split_part(lower(trim(e)), '@', 2)
  END
$$;

-- ============================================================
-- 3) BANされたメールアドレスでの新規登録を拒否（パスワード登録・Google登録の両方）
-- ============================================================
CREATE OR REPLACE FUNCTION public.block_banned_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.banned_emails WHERE normalized_email = public.normalize_email(NEW.email)
  ) THEN
    RAISE EXCEPTION 'このメールアドレスでは登録できません';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS block_banned_email_trg ON auth.users;
CREATE TRIGGER block_banned_email_trg
  BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.block_banned_email();

-- ============================================================
-- 4) profiles の保護を強化（退会・BANの状態を、本人がブラウザから書き換えられないようにする）
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role NOT IN ('user', 'salon') THEN
      RAISE EXCEPTION 'role % は設定できません', NEW.role;
    END IF;
    IF NEW.is_banned IS TRUE OR NEW.is_deleted IS TRUE THEN
      RAISE EXCEPTION 'この状態では作成できません';
    END IF;
  ELSIF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'role は変更できません';
  ELSIF NEW.is_deleted IS DISTINCT FROM OLD.is_deleted
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
     OR NEW.is_banned IS DISTINCT FROM OLD.is_banned
     OR NEW.banned_at IS DISTINCT FROM OLD.banned_at
     OR NEW.ban_reason IS DISTINCT FROM OLD.ban_reason THEN
    RAISE EXCEPTION '退会・利用停止の状態は変更できません';
  END IF;
  RETURN NEW;
END;
$$;

-- 退会またはBANになったオーナーのサロンを、自動で非公開にする（解除しても自動では再公開しない）
CREATE OR REPLACE FUNCTION public.hide_salon_on_withdraw()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.is_deleted IS TRUE AND OLD.is_deleted IS DISTINCT FROM TRUE)
     OR (NEW.is_banned IS TRUE AND OLD.is_banned IS DISTINCT FROM TRUE) THEN
    UPDATE public.salons SET is_active = false WHERE owner_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hide_salon_on_withdraw_trg ON public.profiles;
CREATE TRIGGER hide_salon_on_withdraw_trg
  AFTER UPDATE OF is_deleted, is_banned ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.hide_salon_on_withdraw();

-- ============================================================
-- 5) 退会・BAN・解除の本体（サーバー処理＝service_roleからのみ実行できる）
-- ============================================================
CREATE OR REPLACE FUNCTION public.withdraw_account(uid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  cur_email text;
  masked text := 'deleted+' || replace(uid::text, '-', '') || '@deleted.invalid';
  r text;
BEGIN
  SELECT email INTO cur_email FROM auth.users WHERE id = uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'user not found'; END IF;
  SELECT role INTO r FROM public.profiles WHERE id = uid;
  IF r = 'admin' THEN RAISE EXCEPTION 'admin cannot withdraw'; END IF;

  -- 元のメールアドレスを別に保管（まだ付け替えていない場合のみ）
  IF cur_email IS NOT NULL AND cur_email <> masked THEN
    INSERT INTO public.withdrawn_accounts (user_id, original_email) VALUES (uid, cur_email)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  UPDATE public.profiles
  SET is_deleted = true, deleted_at = COALESCE(deleted_at, now()), username = masked
  WHERE id = uid;

  UPDATE auth.users
  SET email = masked, banned_until = now() + interval '100 years'
  WHERE id = uid;

  DELETE FROM auth.identities WHERE user_id = uid;   -- Google等の連携を外す（同じGoogleアカウントで再入会できる）
  DELETE FROM auth.sessions WHERE user_id = uid;     -- 全端末のログイン状態を破棄

  INSERT INTO public.moderation_log (user_id, action, actor) VALUES (uid, 'withdraw', uid);
END;
$$;

CREATE OR REPLACE FUNCTION public.ban_account(uid uuid, why text, actor uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  target_email text;
  r text;
BEGIN
  SELECT role INTO r FROM public.profiles WHERE id = uid;
  IF r = 'admin' THEN RAISE EXCEPTION 'admin cannot be banned'; END IF;

  -- 退会済みの場合は、保管してある元のメールアドレスをBAN対象にする
  SELECT COALESCE(
    (SELECT original_email FROM public.withdrawn_accounts WHERE user_id = uid),
    (SELECT email FROM auth.users WHERE id = uid)
  ) INTO target_email;
  IF target_email IS NULL THEN RAISE EXCEPTION 'user not found'; END IF;

  INSERT INTO public.banned_emails (normalized_email, original_email, user_id, reason, banned_by)
  VALUES (public.normalize_email(target_email), target_email, uid, why, actor)
  ON CONFLICT (normalized_email) DO UPDATE
    SET reason = EXCLUDED.reason, user_id = EXCLUDED.user_id, banned_by = EXCLUDED.banned_by, banned_at = now();

  UPDATE public.profiles SET is_banned = true, banned_at = now(), ban_reason = why WHERE id = uid;
  UPDATE auth.users SET banned_until = now() + interval '100 years' WHERE id = uid;
  DELETE FROM auth.sessions WHERE user_id = uid;

  INSERT INTO public.moderation_log (user_id, action, reason, actor) VALUES (uid, 'ban', why, actor);
END;
$$;

CREATE OR REPLACE FUNCTION public.unban_account(uid uuid, actor uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  DELETE FROM public.banned_emails WHERE user_id = uid;
  UPDATE public.profiles SET is_banned = false, banned_at = NULL, ban_reason = NULL WHERE id = uid;
  -- 退会済みのアカウントは、ログイン禁止のまま残す
  UPDATE auth.users SET banned_until = NULL
  WHERE id = uid AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid AND is_deleted IS TRUE);
  INSERT INTO public.moderation_log (user_id, action, actor) VALUES (uid, 'unban', actor);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.withdraw_account(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ban_account(uuid, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.unban_account(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.withdraw_account(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.ban_account(uuid, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.unban_account(uuid, uuid) TO service_role;

-- ============================================================
-- 6) すでに退会済みのアカウントを、新しい方式（匿名化して凍結）に切り替える
--    実行前に、対象件数を確認する場合:
--    SELECT count(*) FROM public.profiles p JOIN auth.users u ON u.id = p.id
--    WHERE p.is_deleted AND p.role <> 'admin' AND u.email NOT LIKE 'deleted+%@deleted.invalid';
-- ============================================================
SELECT public.withdraw_account(p.id)
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.is_deleted IS TRUE
  AND COALESCE(p.role, '') <> 'admin'
  AND u.email NOT LIKE 'deleted+%@deleted.invalid';

COMMIT;

-- 実行後の確認:
-- 1) 退会済みだったテスト用アカウントの元のメールアドレスで、新規登録できる。
-- 2) 関数が一般ユーザーから呼べない: SET LOCAL ROLE authenticated; SELECT public.ban_account(gen_random_uuid(),'x',gen_random_uuid()); → permission denied
