-- ロール・サロン承認状態の保護（Supabase SQLエディタで実行）
-- 目的: 一般ユーザー／サロンが、自分の role や、サロンの is_active / status を
--       ブラウザ（anon/authenticated）から書き換えて管理者・公開状態になるのを防ぐ。
-- 既存のRLSポリシーに依存せず、トリガーで最後の砦として止める。
-- SQLエディタ（postgres）や service_role からの操作は auth.uid() が NULL なので許可される。

-- 呼び出し元が管理者か判定（RLSの再帰を避けるため SECURITY DEFINER）
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin');
$$;

-- profiles.role の保護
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
  ELSIF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'role は変更できません';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_role_trg ON public.profiles;
CREATE TRIGGER protect_profile_role_trg
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

-- salons.is_active / status の保護（管理者の承認なしに公開できないようにする）
CREATE OR REPLACE FUNCTION public.protect_salon_approval()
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
    IF NEW.is_active IS TRUE OR COALESCE(NEW.status, 'pending') <> 'pending' THEN
      RAISE EXCEPTION '新規サロンは承認待ち（pending）でのみ登録できます';
    END IF;
  ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active OR NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION '公開状態・承認状態は変更できません';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_salon_approval_trg ON public.salons;
CREATE TRIGGER protect_salon_approval_trg
  BEFORE INSERT OR UPDATE ON public.salons
  FOR EACH ROW EXECUTE FUNCTION public.protect_salon_approval();

-- 実行後の確認:
-- 1) 一般ユーザーでログインし、ブラウザのコンソールから
--    supabase.from('profiles').update({ role: 'admin' }).eq('id', '<自分のID>')
--    がエラーになること。
-- 2) 管理者で /admin からサロンの承認・非公開が従来どおりできること。
