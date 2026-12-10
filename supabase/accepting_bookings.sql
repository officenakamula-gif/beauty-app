-- ネット予約の受付の、ON/OFF（Supabase SQLエディタで実行）
-- 仕様:
--  ・サロンのオーナーが、ダッシュボードから、ネット予約の受付をON/OFFできる（salons.accepting_bookings）
--  ・OFFのときは、お客様は新規の予約ができない。サロンの掲載は残る。画面だけの制限にしないよう、DBでも、新規の予約を拒否する
--  ・すでに入っている予約は、そのまま有効（このSQLは、予約の作成（INSERT）だけを見る。更新・キャンセルなどは、影響を受けない）
-- 冪等（何度実行しても同じ結果）。現在のコードと互換（列の既定値は「受付中」なので、実行しても、挙動は変わらない）。
-- コードのマージの「前」に実行すること（先にマージすると、ダッシュボードの切り替えが、列がないために失敗する）。

BEGIN;

-- 受付中（true）が既定。既存のサロンは、すべて「受付中」になる。
ALTER TABLE public.salons
  ADD COLUMN IF NOT EXISTS accepting_bookings boolean NOT NULL DEFAULT true;

-- 受付停止中のサロンへの、新規の予約を拒否する。
--  ・サロンのオーナー本人は、salons_update_own のポリシーで、この列を更新できる（既存のポリシーのまま）
--  ・管理者と、サーバー処理（service_role・SQLエディタ）は、対象外
CREATE OR REPLACE FUNCTION public.require_accepting_bookings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.salons s
    WHERE s.id = NEW.salon_id AND s.accepting_bookings = false
  ) THEN
    RAISE EXCEPTION '現在ネット予約は受け付けていません。';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS require_accepting_bookings_trg ON public.reservations;
CREATE TRIGGER require_accepting_bookings_trg
  BEFORE INSERT ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.require_accepting_bookings();

COMMIT;

-- 実行後の確認（ROLLBACK するので、データは変わらない）:
--   BEGIN;
--   UPDATE public.salons SET accepting_bookings = false WHERE name = 'テストサロン';
--   -- 受付停止中のサロンへ、お客様として予約しようとすると、エラーになる（画面で、実際に予約を試す）
--   ROLLBACK;
