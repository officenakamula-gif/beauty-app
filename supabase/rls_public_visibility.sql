-- メニュー・スタイリスト・写真の公開範囲を、「サロンが公開されているとき」だけにする（Supabase SQLエディタで実行）
-- 背景: これまで menus / stylists / stylist_schedules / salon_photos / stylist_photos は、
--       「誰でも読める（USING true）」設定だったため、サロンが非公開（承認待ち・掲載停止・退会・BAN）でも、
--       未ログインのままAPIでIDを指定すれば、読めてしまった。
-- 方針: 親のサロンが「見える」場合だけ、読める。
--       「サロンが見える」の判定は、salons の既存ポリシー（salons_select）にそのまま任せる。
--         ・公開中（is_active）で、ブロックされていないサロン → 誰でも
--         ・非公開のサロン → オーナー本人と管理者のみ
--       サブクエリは呼び出した人の権限（RLS）で評価されるため、判定が自動で一致する。
-- 冪等（何度実行しても同じ結果）。変更は読み取り（SELECT）のポリシーだけ。

BEGIN;

-- メニュー
DROP POLICY IF EXISTS "誰でも閲覧可" ON public.menus;
DROP POLICY IF EXISTS menus_select_visible_salon ON public.menus;
CREATE POLICY menus_select_visible_salon ON public.menus FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.salons s WHERE s.id = menus.salon_id));

-- スタイリスト
DROP POLICY IF EXISTS stylists_select ON public.stylists;
DROP POLICY IF EXISTS stylists_select_visible_salon ON public.stylists;
CREATE POLICY stylists_select_visible_salon ON public.stylists FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.salons s WHERE s.id = stylists.salon_id));

-- スタイリストの勤務スケジュール（親のスタイリストが見える場合だけ。stylists のポリシーを通して判定される）
DROP POLICY IF EXISTS public_select_stylist_schedules ON public.stylist_schedules;
DROP POLICY IF EXISTS stylist_schedules_select_visible ON public.stylist_schedules;
CREATE POLICY stylist_schedules_select_visible ON public.stylist_schedules FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.stylists st WHERE st.id = stylist_schedules.stylist_id));

-- サロンの写真
DROP POLICY IF EXISTS salon_photos_select ON public.salon_photos;
DROP POLICY IF EXISTS salon_photos_select_visible_salon ON public.salon_photos;
CREATE POLICY salon_photos_select_visible_salon ON public.salon_photos FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.salons s WHERE s.id = salon_photos.salon_id));

-- スタイリストの写真
DROP POLICY IF EXISTS stylist_photos_select ON public.stylist_photos;
DROP POLICY IF EXISTS stylist_photos_select_visible_salon ON public.stylist_photos;
CREATE POLICY stylist_photos_select_visible_salon ON public.stylist_photos FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.salons s WHERE s.id = stylist_photos.salon_id));

COMMIT;

-- 実行後の確認（SQLエディタで。ROLLBACK するので、データは変わらない）:
--   BEGIN;
--   SET LOCAL ROLE anon;
--   -- 公開中のサロンのメニューは読める（件数が0より大きい）
--   SELECT count(*) FROM public.menus m WHERE m.salon_id IN (SELECT id FROM public.salons WHERE is_active);
--   -- 非公開のサロン（承認待ち・停止中・退会）のメニュー・スタイリスト・写真は読めない（すべて0）
--   SELECT count(*) FROM public.menus WHERE salon_id IN (SELECT id FROM public.salons WHERE NOT is_active);
--   ROLLBACK;
-- ※ anon では salons 自体が公開中のものしか見えないため、上の2つ目は「salons を直接引くと0件」でも構いません。
--   確実なのは、サロン一覧を全件読める service_role / postgres 側で非公開サロンのIDを調べ、
--   その ID を指定して、anon で menus / stylists / salon_photos / stylist_photos を読み、0件になることを確認する方法です。
