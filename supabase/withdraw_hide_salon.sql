-- 退会（profiles.is_deleted = true）したオーナーのサロンを、自動で非公開にする（Supabase SQLエディタで実行）
-- 背景: セキュリティ対応で、サロンオーナーは自分で is_active を変更できなくなったため、
--       退会時の非公開化はDB側で行う。
CREATE OR REPLACE FUNCTION public.hide_salon_on_withdraw()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_deleted IS TRUE AND OLD.is_deleted IS DISTINCT FROM TRUE THEN
    UPDATE public.salons SET is_active = false WHERE owner_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hide_salon_on_withdraw_trg ON public.profiles;
CREATE TRIGGER hide_salon_on_withdraw_trg
  AFTER UPDATE OF is_deleted ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.hide_salon_on_withdraw();

-- 既に退会済みのサロンを非公開にする（実行前に件数を確認: SELECT count(*) FROM salons s JOIN profiles p ON p.id = s.owner_id WHERE p.is_deleted AND s.is_active;）
UPDATE public.salons s SET is_active = false
FROM public.profiles p
WHERE p.id = s.owner_id AND p.is_deleted IS TRUE AND s.is_active IS TRUE;
