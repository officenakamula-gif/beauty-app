-- 予約枠の判定を、お客様の画面でも正しく行えるようにする（Supabase SQLエディタで実行）
-- 背景: お客様の画面は、空き枠を、他のお客様の予約・スタッフの予定ブロック・サロンの例外日（臨時休業など）から計算している。
--       ところが、これらのテーブルは、お客様からは読めない設定（予約は本人とサロンのみ、ブロックと例外日はオーナーのみ）のため、
--       他のお客様の予約が「空き」に見え、休業日も選べてしまう。さらに、予約の作成時の重複チェックも、
--       他人の予約が見えないため、機能していない（二重予約が成立しうる）。
-- 対応:
--  1) get_salon_availability(サロンID): 予約済みの時間帯、スタッフのブロック、例外日だけを返す関数。
--     個人情報（誰が予約したか、備考、金額など）は返さない。公開中のサロン（オーナー・管理者は非公開でも可）のみ。
--  2) prevent_double_booking: 予約の作成時に、同じサロン・同じスタイリスト（指名なし同士を含む）で、
--     時間が重なる「承認待ち・確定」の予約があれば、DB側で拒否する。同時に申し込まれても、順番に処理される。
-- 冪等（何度実行しても同じ結果）。コードのマージの前に実行してよい（現在のコードにも影響しない）。

BEGIN;

-- ============================================================
-- 1) 空き枠の判定に必要な情報だけを返す
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_salon_availability(p_salon_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  visible boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.salons s
    WHERE s.id = p_salon_id
      AND (s.is_active = true OR s.owner_id = auth.uid() OR public.is_admin())
  ) INTO visible;

  IF NOT visible THEN
    RETURN jsonb_build_object('reservations', '[]'::jsonb, 'stylist_blocks', '[]'::jsonb, 'exceptions', '[]'::jsonb);
  END IF;

  RETURN jsonb_build_object(
    'reservations', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'stylist_id', r.stylist_id,
        'reserved_at', r.reserved_at,
        'status', r.status,
        'duration', COALESCE(m.duration, 60)
      ))
      FROM public.reservations r
      LEFT JOIN public.menus m ON m.id = r.menu_id
      WHERE r.salon_id = p_salon_id
        AND r.status NOT IN ('cancelled', 'expired')
        AND r.reserved_at >= now() - interval '1 day'
        AND r.reserved_at <= now() + interval '62 days'
    ), '[]'::jsonb),
    'stylist_blocks', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'stylist_id', b.stylist_id,
        'date', b.date,
        'is_all_day', b.is_all_day,
        'block_start', b.block_start,
        'block_end', b.block_end
      ))
      FROM public.stylist_blocks b
      JOIN public.stylists st ON st.id = b.stylist_id
      WHERE st.salon_id = p_salon_id
    ), '[]'::jsonb),
    'exceptions', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'date', e.date,
        'type', e.type,
        'open_start', e.open_start,
        'open_end', e.open_end
      ))
      FROM public.salon_exceptions e
      WHERE e.salon_id = p_salon_id
    ), '[]'::jsonb)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_salon_availability(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_salon_availability(uuid) TO anon, authenticated, service_role;

-- ============================================================
-- 2) 二重予約を、DB側で拒否する
--    判定は、画面と同じ考え方: 同じサロン・同じスタイリスト（指名なし同士を含む）で、時間が重なるもの。
--    メニューの所要時間が不明な場合は、画面と同じく60分として扱う。
-- ============================================================
CREATE OR REPLACE FUNCTION public.prevent_double_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_duration int;
  conflict boolean;
BEGIN
  IF NEW.status IN ('cancelled', 'expired') THEN
    RETURN NEW;
  END IF;

  -- 同じサロン・同じスタイリストへの申し込みを、順番に処理する（同時に申し込まれても、すり抜けないように）
  PERFORM pg_advisory_xact_lock(hashtext(NEW.salon_id::text || ':' || COALESCE(NEW.stylist_id::text, '')));

  SELECT COALESCE(duration, 60) INTO new_duration FROM public.menus WHERE id = NEW.menu_id;
  new_duration := COALESCE(new_duration, 60);

  SELECT EXISTS (
    SELECT 1
    FROM public.reservations r
    LEFT JOIN public.menus m ON m.id = r.menu_id
    WHERE r.salon_id = NEW.salon_id
      AND r.stylist_id IS NOT DISTINCT FROM NEW.stylist_id
      AND r.status IN ('pending', 'confirmed')
      AND r.reserved_at < NEW.reserved_at + make_interval(mins => new_duration)
      AND r.reserved_at + make_interval(mins => COALESCE(m.duration, 60)) > NEW.reserved_at
  ) INTO conflict;

  IF conflict THEN
    RAISE EXCEPTION '指定の時間帯は、すでに予約が入っています。別の時間をお選びください。';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_double_booking_trg ON public.reservations;
CREATE TRIGGER prevent_double_booking_trg
  BEFORE INSERT ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.prevent_double_booking();

COMMIT;

-- 実行後の確認（ROLLBACK するので、データは変わらない）:
--   BEGIN;
--   -- 既存の「承認待ち・確定」の予約を1件選び、同じ日時で、もう一度登録しようとする → エラーになる
--   INSERT INTO public.reservations (user_id, salon_id, menu_id, stylist_id, reserved_at)
--   SELECT user_id, salon_id, menu_id, stylist_id, reserved_at FROM public.reservations
--   WHERE status IN ('pending', 'confirmed') LIMIT 1;
--   ROLLBACK;
--   -- 期待: 「指定の時間帯は、すでに予約が入っています。別の時間をお選びください。」
