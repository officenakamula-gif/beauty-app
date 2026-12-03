-- サロンの振込先口座を、専用テーブルに分ける（Supabase SQLエディタで実行）
-- salons テーブルは公開サロンの行が誰でも読めるため、口座情報は別テーブルに置き、
-- 「オーナー本人」と「管理者」だけが読める（RLS）ようにする。
-- ※ 既存の salons には bank_* 列がないため、データの移行は不要。

BEGIN;

CREATE TABLE IF NOT EXISTS public.salon_bank_accounts (
  salon_id uuid PRIMARY KEY REFERENCES public.salons(id) ON DELETE CASCADE,
  bank_name text,
  bank_branch text,
  bank_account_type text NOT NULL DEFAULT 'savings' CHECK (bank_account_type IN ('savings', 'checking')),
  bank_account_number text CHECK (bank_account_number IS NULL OR bank_account_number ~ '^[0-9]{1,8}$'),
  bank_account_name text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.salon_bank_accounts ENABLE ROW LEVEL SECURITY;

-- 匿名ユーザー（未ログイン）には一切見せない
REVOKE ALL ON public.salon_bank_accounts FROM anon;

DROP POLICY IF EXISTS bank_owner_select ON public.salon_bank_accounts;
CREATE POLICY bank_owner_select ON public.salon_bank_accounts FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.salons s WHERE s.id = salon_id AND s.owner_id = auth.uid()));

DROP POLICY IF EXISTS bank_owner_insert ON public.salon_bank_accounts;
CREATE POLICY bank_owner_insert ON public.salon_bank_accounts FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.salons s WHERE s.id = salon_id AND s.owner_id = auth.uid()));

DROP POLICY IF EXISTS bank_owner_update ON public.salon_bank_accounts;
CREATE POLICY bank_owner_update ON public.salon_bank_accounts FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.salons s WHERE s.id = salon_id AND s.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.salons s WHERE s.id = salon_id AND s.owner_id = auth.uid()));

DROP POLICY IF EXISTS bank_admin_select ON public.salon_bank_accounts;
CREATE POLICY bank_admin_select ON public.salon_bank_accounts FOR SELECT
  USING (public.is_admin());

COMMIT;

-- 実行後の確認:
-- 1) 未ログインで /rest/v1/salon_bank_accounts を読むと、拒否または空になる。
-- 2) サロンのオーナーが、ダッシュボードで口座を保存でき、再読み込みしても表示される。
-- 3) 他のサロンのオーナーや一般ユーザーからは読めない。管理者は /admin の振込画面で読める。
