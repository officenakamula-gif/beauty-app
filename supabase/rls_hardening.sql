-- RLS・トリガーの穴をふさぐ（Supabase SQLエディタで実行）
-- 調査結果（2026-12）に基づく。冪等（何度実行しても同じ結果）。

BEGIN;

-- ============================================================
-- 1) 【重大】登録時に role を 'admin' で作れてしまう穴をふさぐ
--    auth.users のトリガー create_profile は、登録時のメタデータの role をそのまま使っていた。
--    signUp を直接呼ぶだけで管理者を作れるため、'user' / 'salon' 以外は 'user' にする。
--    あわせて、確認メール前（セッションなし）は profiles へ直接保存できないため、
--    電話番号などもメタデータから保存する。
-- ============================================================
CREATE OR REPLACE FUNCTION public.create_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r text := COALESCE(NEW.raw_user_meta_data->>'role', 'user');
BEGIN
  IF r NOT IN ('user', 'salon') THEN r := 'user'; END IF;

  INSERT INTO public.profiles
    (id, username, role, full_name, salon_name, phone, display_name, representative_name, business_type, salon_phone)
  VALUES
    (NEW.id, NEW.email, r,
     NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'salon_name',
     NEW.raw_user_meta_data->>'phone', NEW.raw_user_meta_data->>'display_name',
     NEW.raw_user_meta_data->>'representative_name', NEW.raw_user_meta_data->>'business_type',
     NEW.raw_user_meta_data->>'salon_phone')
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
    salon_name = COALESCE(EXCLUDED.salon_name, profiles.salon_name);
  RETURN NEW;
END;
$$;

-- ============================================================
-- 2) 管理者用のポリシー（/admin でユーザー・予約の閲覧、サロンの承認ができるようにする）
-- ============================================================
DROP POLICY IF EXISTS admin_select_profiles ON public.profiles;
CREATE POLICY admin_select_profiles ON public.profiles FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS admin_select_reservations ON public.reservations;
CREATE POLICY admin_select_reservations ON public.reservations FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS admin_update_reservations ON public.reservations;
CREATE POLICY admin_update_reservations ON public.reservations FOR UPDATE
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS admin_update_salons ON public.salons;
CREATE POLICY admin_update_salons ON public.salons FOR UPDATE
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================
-- 3) 予約の改ざん防止
--    - 作成時: 承認待ち・未払いでしか作れない（自分で「確定」にできない）
--    - 更新時: 利用者は「キャンセル」のみ。サロンは状態の変更のみ。
--      予約者・サロン・メニュー・日時・決済関連は変更不可。
--    管理者、サーバー処理（service_role / cron / Stripe）は対象外。
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_reservation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_salon_owner boolean;
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status IS DISTINCT FROM 'pending'
       OR COALESCE(NEW.payment_status, 'unpaid') <> 'unpaid'
       OR NEW.stripe_payment_intent_id IS NOT NULL
       OR NEW.is_paid_out IS TRUE
       OR NEW.completed_at IS NOT NULL THEN
      RAISE EXCEPTION '予約は承認待ちでのみ作成できます';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: 変更不可の項目
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.salon_id IS DISTINCT FROM OLD.salon_id
     OR NEW.menu_id IS DISTINCT FROM OLD.menu_id
     OR NEW.stylist_id IS DISTINCT FROM OLD.stylist_id
     OR NEW.reserved_at IS DISTINCT FROM OLD.reserved_at
     OR NEW.stripe_payment_intent_id IS DISTINCT FROM OLD.stripe_payment_intent_id
     OR NEW.payment_status IS DISTINCT FROM OLD.payment_status
     OR NEW.is_paid_out IS DISTINCT FROM OLD.is_paid_out
     OR NEW.completed_at IS DISTINCT FROM OLD.completed_at
     OR NEW.timeout_at IS DISTINCT FROM OLD.timeout_at THEN
    RAISE EXCEPTION 'この項目は変更できません';
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.salons WHERE id = OLD.salon_id AND owner_id = auth.uid())
    INTO is_salon_owner;

  IF NOT is_salon_owner THEN
    -- 利用者: キャンセルのみ
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancelled' THEN
      RAISE EXCEPTION '利用者はキャンセルのみ可能です';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_reservation_trg ON public.reservations;
CREATE TRIGGER protect_reservation_trg
  BEFORE INSERT OR UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.protect_reservation();

-- ============================================================
-- 4) 画像ストレージ: 他人がアップロードした画像を削除できないようにする
--    （これまでは、ログインしていれば誰でも、どの画像も削除できた）
-- ============================================================
DROP POLICY IF EXISTS salon_images_delete ON storage.objects;
CREATE POLICY salon_images_delete ON storage.objects FOR DELETE
  USING (bucket_id = 'salon-images' AND owner = auth.uid());

-- ============================================================
-- 5) サロン一覧のブロック判定の誤りを修正
--    旧: blocks.blocked_salon_id = blocks.id （自分自身と比較しており、ブロックが効かない）
--    新: blocks.blocked_salon_id = salons.id
-- ============================================================
DROP POLICY IF EXISTS salons_select ON public.salons;
CREATE POLICY salons_select ON public.salons FOR SELECT USING (
  (is_active = true AND NOT EXISTS (
    SELECT 1 FROM public.blocks b
    WHERE b.blocker_id = auth.uid() AND b.blocked_salon_id = salons.id
  ))
  OR public.is_admin()
  OR owner_id = auth.uid()
);

COMMIT;

-- 実行後の確認:
-- 1) 管理者で /admin を開き、ユーザー・予約・サロンが表示され、承認・非公開ができる。
-- 2) 一般ユーザーのコンソールから、自分の予約を status='confirmed' に更新するとエラーになる。
-- 3) 登録APIを直接呼び、data.role='admin' で登録しても、profiles.role は 'user' になる。
