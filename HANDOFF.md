# beauty-app 引き継ぎ書（仕様書＋指示書）

作成日: 2026-11-28

---

## 1. プロジェクト概要

| 項目 | 内容 |
|---|---|
| 名称 | beauty-app（美容サロン予約アプリ） |
| 技術 | Next.js 16.1.6（App Router, Turbopack）/ React 19 / TypeScript / Tailwind 4 |
| DB・認証 | Supabase（プロジェクトID: xrxcmwkzvvcedsyfasbi） |
| 決済 | Stripe（stripe ^20.3.1, @stripe/stripe-js ^8.8.0）※現在は休止方針 |
| ホスティング | Vercel（Hobby） |
| 本番URL | https://beauty-app-mhst.vercel.app |
| GitHub | https://github.com/officenakamula-gif/beauty-app |
| ローカルパス（ユーザー環境） | `D:\dev\beauty-app` |

### ルール（既存の `CLAUDE_CODE_INSTRUCTIONS.md` より）
- gitコミットメッセージは**日本語**
- モバイル対応はCSSクラス＋`@media`のみ（インラインstyleの変更禁止）

---

## 2. 実装済み機能

- 認証（`/auth`）: 一般ユーザー／サロン掲載の2ロールで新規登録。サロンは登録時に `salons` が自動作成され `is_active: true` で公開（**登録は完全無料**）
- サロン管理（`/dashboard`）: メニュー、スタイリスト、スケジュール、スタッフ予定ブロック、サロン例外日、写真、予約受付締切時間（1〜72時間）、キャンセルポリシー
- 予約: スロット計算V2（例外日・スタッフブロック対応）、JST固定の集計・CSV
- Googleカレンダー連携（サロン側自動追加／ユーザー側手動追加）
- 登録後のメール送信完了画面、初回限定クーポン訴求、シェアボタン
- マニュアル（`/manual/user`, `/manual/salon`）、規約、プライバシー、ガイド
- cron: `/api/cron/expire`（期限切れ）、`/api/cron/complete`（完了処理）
- Stripe事前決済のAPI（作成・キャプチャ・キャンセル・webhook）とダッシュボードの支払いステータスバッジ ※下記「4. Stripeの扱い」参照

---

## 3. 現状の確認結果（2026-11-28）

- `npm run build`: **成功**（全19ルート）。ただし `STRIPE_SECRET_KEY` が未設定だと、Stripe 4ルートの読み込み時に `Neither apiKey nor config.authenticator provided` で失敗する。ローカルで再現するときはダミー値で通る
  ```bash
  STRIPE_SECRET_KEY=sk_test_dummy STRIPE_WEBHOOK_SECRET=whsec_dummy \
  NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy \
  SUPABASE_SERVICE_ROLE_KEY=dummy npm run build
  ```
- Stripe APIバージョンは4ファイルとも `2026-01-28.clover` に修正済み
- `confirmCardPayment` / `tok_visa` のテスト用コードは削除済み
- `main` は最新コミット `3186502`（ダッシュボード予約一覧に支払いステータスバッジを表示）

---

## 4. Stripeの扱い（方針）

**有料サービス開始までStripeは実装しない。** それまでは事前決済をオフで運用する。

### 未完了（再開時のTODO）
- カード入力UI（Stripe Elements）が未実装。現状はPaymentIntentを作るだけで、ユーザーがカードを入力する画面がない
- Vercelに `STRIPE_WEBHOOK_SECRET` が未設定
  - Stripeダッシュボードでwebhook登録: `https://beauty-app-mhst.vercel.app/api/stripe/webhook`
  - イベント: `payment_intent.amount_capturable_updated`, `payment_intent.succeeded`, `payment_intent.canceled`
- `src/app/api/cron/expire/route.ts` に、3日自動キャンセル時の `/api/stripe/cancel` 呼び出しが入っていない（grepで未検出）

### 事前決済をオフにするための作業

| # | 作業 | 状態 |
|---|---|---|
| 1 | コード: 新規サロンの初期値を `false` に変更 | **コミット済みだが未push**（下記5参照） |
| 2 | Supabase: 列のデフォルトを `false` に変更 | **未実施** |
| 3 | Supabase: 既存サロンを一括で `false` に変更 | **未実施** |

Supabase SQLエディタで実行するSQL:
```sql
ALTER TABLE salons ALTER COLUMN use_prepayment SET DEFAULT false;
```
```sql
UPDATE salons SET use_prepayment = false WHERE use_prepayment = true;
```

背景: DBのデフォルトとダッシュボードの初期値が `true` だったため、新規登録サロンでも予約画面に「💳 カード決済して予約申請する」ボタンが出てしまう。カード入力画面がないので、ユーザーが混乱する。

---

## 5. 未pushの変更（最重要）

GitHubへのpushが **403** で失敗している。原因は「Claude GitHub App／GitHub連携の権限がこのリポジトリに対して切れている」こと。前のセッションで以前は成功していたが、原因は特定できていない。

旧セッションのコンテナ内に、次の1コミットが残っている（コンテナ破棄で消える可能性あり）。

- ブランチ: `claude/zealous-goldberg-s6r99h`
- 内容: `src/app/dashboard/page.tsx` の2行のみ

```diff
-        use_prepayment: true,
+        use_prepayment: false,          // 74行目付近（新規サロンの初期値）
-                use_prepayment: salonData.use_prepayment ?? true,
+                use_prepayment: salonData.use_prepayment ?? false,   // 128行目付近
```

消えていた場合は、上の2か所を同じように直せばよい（修正はこれだけ）。

---

## 6. 新しいチャットへの指示書（ここからコピーして貼る）

```
beauty-app の作業を引き継ぎます。リポジトリ直下の HANDOFF.md を読んで、現状を把握してください。
（HANDOFF.md が見つからなければ、このチャットに貼る内容が本文です。）

前提:
- Stripeは有料サービス開始までやらない。事前決済はオフで運用する。
- コミットメッセージは日本語。モバイル対応はCSSクラス＋@mediaのみ（インラインstyle変更禁止）。

やってほしいこと（順番に）:
1. GitHubの再接続（ブラウザ操作）
   - https://claude.ai/connect-github を開いてGitHubを再接続し、officenakamula-gif で承認する
   - https://github.com/apps/claude/installations/select_target で Claude GitHub App の対象に beauty-app が入っているか確認し、なければ追加する
2. 未pushの変更の確認
   - ブランチ claude/zealous-goldberg-s6r99h にコミット「事前決済のデフォルトをオフに変更」があるか確認し、あればpush
   - なければ HANDOFF.md の「5」の2行修正をやり直してコミット・push
3. Supabaseの設定（ブラウザ操作）
   - プロジェクト xrxcmwkzvvcedsyfasbi のSQLエディタで、HANDOFF.md「4」の2つのSQLを実行する
   - UPDATE は既存データを変更するので、実行前に対象件数（SELECT count(*) ... WHERE use_prepayment = true）を私に見せて確認を取ること
4. 動作確認
   - 本番URLで、サロンの予約画面に「カード決済」の表示が出ないことを確認する
   - 新規ユーザー登録と新規サロン登録が無料で完了することを確認する（テストデータは作ったら削除するか、私に確認する）

注意:
- 本番DBの更新（UPDATE等）、アカウント作成、GitHubへのpushなど外部に影響する操作は、実行前に私に確認すること。
- 私のメールアドレスなど個人情報は、外部サービスへの入力や送信に使わないこと。
```

---

## 7. 参考

- ルート一覧: `/`, `/admin`, `/auth`, `/dashboard`, `/guide`, `/manual/{salon,user}`, `/mypage`, `/privacy`, `/terms`, `/salons/[id]`, `/api/cron/*`, `/api/stripe/*`, `/auth/callback`, `/auth/google/{calendar,callback}`
- 既存の指示書: `CLAUDE_CODE_INSTRUCTIONS.md`（Stripe実装時のメモ。タスク1〜3は完了済み）
- リポジトリ直下の空ファイル `code` は不要の可能性あり（削除は要確認）
- `README.md` はcreate-next-appの初期状態のまま
