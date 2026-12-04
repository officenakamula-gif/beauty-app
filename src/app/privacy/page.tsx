'use client'
import Link from 'next/link'
import { OPERATOR_NAME, SERVICE_NAME, CONTACT_EMAIL, LEGAL_UPDATED_AT } from '@/lib/legal'

const grad = 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)'
const gradText: any = { background: grad, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }

export default function PrivacyPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA' }}>
      <div style={{ background: '#333', color: '#ccc', fontSize: 11, textAlign: 'center', padding: '5px 0' }}>
        美容サロンの検索・予約サイト｜Salon de Beauty
      </div>
      <header className="sp-header" style={{ background: 'white', borderBottom: '1px solid #DBDBDB', padding: '0 32px', height: 56, display: 'flex', alignItems: 'center' }}>
        <Link href="/" style={{ fontSize: 20, fontWeight: 700, textDecoration: 'none', ...gradText }}>Salon de Beauty</Link>
      </header>

      <div className="sp-content-main" style={{ maxWidth: 760, margin: '0 auto', padding: '40px 32px 80px' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8, ...gradText }}>プライバシーポリシー</h1>
        <p style={{ fontSize: 12, color: '#737373', marginBottom: 40 }}>最終更新日：{LEGAL_UPDATED_AT}</p>

        {[
          {
            title: 'はじめに',
            body: `${OPERATOR_NAME}（以下「運営者」）は、「${SERVICE_NAME}」（以下「本サービス」）における利用者の個人情報を、個人情報の保護に関する法律その他の関係法令を遵守し、以下のとおり取り扱います。`
          },
          {
            title: '1. 取得する情報',
            body: '本サービスでは、以下の情報を取得します。\n\n【一般ユーザー】\n・氏名、メールアドレス、電話番号（任意）、表示名（任意）\n・パスワード（暗号化して保存します。運営者は平文を確認できません）\n・Googleログインを利用した場合のGoogleアカウントの基本情報（メールアドレス・氏名等）\n\n【サロンオーナー】\n・代表者・担当者の氏名、事業形態（個人／法人）\n・サロン名、電話番号、住所、メニュー、営業時間、写真等のサロン情報\n・振込先口座情報（銀行名、支店名、預金種別、口座番号、口座名義）\n・Googleカレンダー連携を行った場合のアクセス権限情報（トークン）\n\n【予約・利用に関する情報】\n・予約日時、メニュー、担当者、備考欄の入力内容、アップロードされた参考画像、予約の状況（承認・キャンセル等）\n・ブロック設定、運営者・サロンからの通知の履歴\n\n【自動的に取得する情報】\n・ログイン状態を維持するための情報（Cookie・ブラウザのストレージ）\n・アクセスログ（IPアドレス、ブラウザの種類等。ホスティング・データベース事業者のサーバーに記録されます）\n\n※ 現在、本サービスではオンライン決済は提供していません。将来導入する場合は、本ポリシーを改定し、事前にお知らせします。'
          },
          {
            title: '2. 利用目的',
            body: '取得した情報は、以下の目的で利用します。\n・本サービスの提供・運営、アカウントの管理\n・予約の取り次ぎ、確認・変更・キャンセル等のご連絡（メール送信を含みます）\n・サロンへの売上の精算・振込（振込先口座情報）\n・Googleカレンダーへの予約の登録（連携を行った場合）\n・お問い合わせへの対応\n・不正利用・迷惑行為の防止、利用規約違反への対応\n・運営者からの重要なお知らせの送信\n・サービスの改善（個人を特定できない形での統計・分析）'
          },
          {
            title: '3. 第三者への提供',
            body: '運営者は、以下の場合を除き、個人データを第三者に提供しません。\n・ご本人の同意がある場合\n・一般ユーザーが予約申請を行った場合に、予約を受けるサロンへ、予約対応に必要な情報（氏名、メールアドレス、電話番号、備考、参考画像等）を提供する場合\n・法令に基づく場合\n・人の生命、身体または財産の保護のために必要で、ご本人の同意を得ることが困難な場合\n\n※ 次項の委託先への提供は、第三者提供には当たりません。'
          },
          {
            title: '4. 業務の委託と外部サービス',
            body: '運営者は、本サービスの運営のために、以下の事業者のサービスを利用し、必要な範囲で個人情報の取扱いを委託します。委託にあたっては、適切な管理が行われるよう配慮します。\n・Supabase（データベース、認証、画像の保存）\n・Vercel（ウェブサイトのホスティング）\n・Resend（メールの送信）\n・Google（Googleログイン、Googleカレンダー連携）\n・Stripe（オンライン決済を導入した場合）'
          },
          {
            title: '5. 外国にある事業者への提供',
            body: 'データベースと画像の保存（Supabase）は、日本（東京リージョン）のサーバーで管理しています。\nただし、ウェブサイトのホスティング（Vercel）、メールの送信（Resend）、Googleのサービス等は、アメリカ合衆国など日本国外で処理される場合があり、その場合、個人データが日本国外で取り扱われます。各事業者は、個人情報の保護に関する体制を整備しています。'
          },
          {
            title: '6. 安全管理措置',
            body: '運営者は、個人情報の漏えい・滅失・毀損を防ぐため、以下の措置を講じます。\n・通信の暗号化（SSL/TLS）\n・データベースの行単位のアクセス制御（本人と必要な権限者のみが参照できる設定）\n・振込先口座情報は、サロン本人と運営者のみが閲覧できるよう制限\n・管理者権限を持つ者の限定\n・パスワードの暗号化保存'
          },
          {
            title: '7. Cookie等の利用',
            body: '本サービスは、ログイン状態を維持するために、Cookieおよびブラウザのストレージを使用します。現在、広告配信やアクセス解析を目的としたCookie等は使用していません。ブラウザの設定によりCookieを無効にできますが、その場合、ログインなど一部の機能が利用できなくなります。'
          },
          {
            title: '8. 保有期間と削除',
            body: '・アカウント情報および予約情報は、ご利用の期間中、保有します。\n・退会後は、退会したアカウントでログインできなくなります。ログイン用のメールアドレスは匿名のものに置き換えます。元のメールアドレスは、トラブル対応と不正利用の防止のために、必要な期間、ログイン用の情報とは切り離して保管し、その後、削除します。\n・予約履歴・取引の記録等は、トラブル対応、不正利用の防止、会計処理等のために必要な期間、保有し、その後、削除または個人を特定できない形に加工します。\n・退会後に、同じメールアドレスで再入会した場合、新しい登録として扱い、以前の予約履歴等は引き継ぎません。\n・利用規約に違反して利用を永久に停止した場合は、再登録を防ぐため、そのメールアドレス（および表記違いのアドレス）と停止の理由を保管します。\n・振込先口座情報は、退会後、精算・振込が完了し、会計上必要な期間を経過したのち、削除します。'
          },
          {
            title: '9. 開示・訂正・利用停止・削除の請求',
            body: 'ご本人は、運営者が保有する自己の個人情報について、開示・訂正・利用停止・削除を請求できます。下記のお問い合わせ先までご連絡ください。ご本人であることを確認したうえで、合理的な期間内に対応します。\n登録情報の一部は、マイページ（サロンオーナーはダッシュボード）から、ご自身で変更・退会できます。'
          },
          {
            title: '10. プライバシーポリシーの変更',
            body: '本ポリシーは、法令の改正やサービスの変更に応じて、変更することがあります。変更後は本ページに掲載し、重要な変更はメール等でお知らせします。'
          },
          {
            title: '11. 事業者情報・お問い合わせ窓口',
            body: `事業者：${OPERATOR_NAME}\nサービス名：${SERVICE_NAME}\nお問い合わせ：${CONTACT_EMAIL}`
          },
        ].map(section => (
          <div key={section.title} style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111', marginBottom: 10 }}>{section.title}</h2>
            <p style={{ fontSize: 13, color: '#555', lineHeight: 2.0, whiteSpace: 'pre-line' }}>{section.body}</p>
          </div>
        ))}

        <div style={{ borderTop: '1px solid #DBDBDB', paddingTop: 24, marginTop: 40 }}>
          <p style={{ fontSize: 12, color: '#737373' }}>お問い合わせ：{CONTACT_EMAIL}</p>
        </div>
      </div>

      <footer className="sp-footer" style={{ background: '#222', color: '#999', padding: '24px 32px', textAlign: 'center' }}>
        <div style={{ fontSize: 11, color: '#555', marginBottom: 12 }}>
          <Link href="/terms" style={{ color: '#777', textDecoration: 'none', margin: '0 12px' }}>利用規約</Link>
          <Link href="/privacy" style={{ color: '#777', textDecoration: 'none', margin: '0 12px' }}>プライバシーポリシー</Link>
          <Link href="/guide" style={{ color: '#777', textDecoration: 'none', margin: '0 12px' }}>ご利用ガイド</Link>
        </div>
        <div style={{ fontSize: 11, color: '#555' }}>© 2026 {OPERATOR_NAME} All rights reserved.</div>
      </footer>
    </div>
  )
}