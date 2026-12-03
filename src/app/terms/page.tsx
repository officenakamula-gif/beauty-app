'use client'
import Link from 'next/link'
import { OPERATOR_NAME, SERVICE_NAME, CONTACT_EMAIL, LEGAL_UPDATED_AT } from '@/lib/legal'

const grad = 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)'
const gradText: any = { background: grad, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }

export default function TermsPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA' }}>
      <div style={{ background: '#333', color: '#ccc', fontSize: 11, textAlign: 'center', padding: '5px 0' }}>
        美容サロンの検索・予約サイト｜Salon de Beauty
      </div>
      <header className="sp-header" style={{ background: 'white', borderBottom: '1px solid #DBDBDB', padding: '0 32px', height: 56, display: 'flex', alignItems: 'center' }}>
        <Link href="/" style={{ fontSize: 20, fontWeight: 700, textDecoration: 'none', ...gradText }}>Salon de Beauty</Link>
      </header>

      <div className="sp-content-main" style={{ maxWidth: 760, margin: '0 auto', padding: '40px 32px 80px' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8, ...gradText }}>利用規約</h1>
        <p style={{ fontSize: 12, color: '#737373', marginBottom: 40 }}>最終更新日：{LEGAL_UPDATED_AT}</p>

        {[
          {
            title: '第1条（適用）',
            body: `本規約は、${OPERATOR_NAME}（以下「運営者」）が提供する「${SERVICE_NAME}」（以下「本サービス」）の利用条件を定めるものです。\n本サービスを利用するすべての方（一般ユーザーおよびサロンオーナー。以下あわせて「利用者」）は、本規約に同意したうえで本サービスをご利用ください。`
          },
          {
            title: '第2条（本サービスの位置づけ）',
            body: '本サービスは、美容サロンの情報掲載と、一般ユーザーによる予約申請の取り次ぎの場を提供するものです。\n運営者は、サロンが提供する施術・サービスの当事者ではありません。施術等に関する契約は、一般ユーザーとサロンとの間で成立します。\n料金のお支払い方法は、各サロンが掲載するお支払い方法に従います。'
          },
          {
            title: '第3条（利用登録）',
            body: '・利用登録は、所定の手順に従い、真実かつ正確な情報を入力して行うものとします。\n・未成年の方は、保護者の同意を得たうえでご利用ください。\n・サロン掲載は、運営者による審査を経て開始されます。運営者は、審査の結果、掲載をお断りすることがあります。\n・利用者は、自己のアカウント（メールアドレス・パスワード）を自己の責任で管理するものとし、第三者に貸与・共有してはなりません。\n・登録情報に変更があった場合は、速やかに更新してください。'
          },
          {
            title: '第4条（予約の成立とキャンセル）',
            body: '・予約は、一般ユーザーの予約申請に対して、サロンが承認した時点で成立します。\n・予約申請から3日以内にサロンの承認がない場合、その予約申請は自動的にキャンセルされます。\n・予約のキャンセルの条件およびキャンセル料の有無は、各サロンが定めるキャンセルポリシー（予約画面等に表示）に従います。\n・サロンは、承認した予約を誠実に履行するものとします。\n・運営者は、キャンセル料その他、サロンと一般ユーザーとの間の紛争に関与せず、責任を負いません。'
          },
          {
            title: '第5条（サロンオーナーの責任）',
            body: 'サロンオーナーは、次の事項を遵守するものとします。\n・掲載する情報（メニュー、料金、営業時間、写真、所在地等）を正確かつ最新に保つこと。\n・関係法令を遵守し、営業に必要な許認可・資格を有していること。\n・予約を通じて取得した一般ユーザーの個人情報を、予約対応の目的の範囲でのみ利用し、適切に管理すること。\n・掲載する写真その他のコンテンツについて、必要な権利を有していること。サロンオーナーは、運営者に対し、本サービス上での表示・運営に必要な範囲で、これらを無償で利用する権利を許諾するものとします。\n・振込先口座その他の登録情報を正確に登録すること。'
          },
          {
            title: '第6条（禁止事項）',
            body: '利用者は、以下の行為をしてはなりません。\n・法令または公序良俗に違反する行為\n・虚偽の情報を登録する行為、他人になりすます行為\n・スパム・いたずら目的での掲載申請や予約申請（無断キャンセルの繰り返しを含みます）\n・他の利用者、サロン、第三者の権利・利益を侵害する行為、迷惑行為\n・本サービスで知り得た個人情報を、目的外に利用・第三者に提供する行為\n・不正アクセス、システムへの過度な負荷、その他本サービスの運営を妨害する行為\n・反社会的勢力に対する利益供与、その他運営者が不適切と判断する行為'
          },
          {
            title: '第7条（料金）',
            body: 'ベータ期間中は無料でサービスをご利用いただけます。\n有料プラン・手数料等を設ける場合は、その内容とお支払い方法を事前にメール等でご案内します。'
          },
          {
            title: '第8条（利用停止・登録の抹消）',
            body: '運営者は、利用者が本規約に違反した場合、またはそのおそれがあると判断した場合、事前の通知なく、掲載の削除、予約のキャンセル、利用の停止、登録の抹消を行うことがあります。'
          },
          {
            title: '第9条（サービスの変更・停止）',
            body: '運営者は、システムの保守・障害・天災その他の事情により、利用者への事前通知なく、本サービスの内容を変更し、または提供を一時的もしくは終了することがあります。'
          },
          {
            title: '第10条（免責事項）',
            body: '・運営者は、本サービスに掲載された情報の正確性・完全性、およびサロンが提供する施術・サービスの品質について、保証しません。\n・運営者は、サロンと一般ユーザーとの間、または利用者間のトラブルについて、責任を負いません。\n・運営者は、運営者に故意または重大な過失がある場合を除き、本サービスの利用により利用者に生じた損害について責任を負いません。また、運営者が責任を負う場合でも、その範囲は、通常かつ直接の損害に限ります。'
          },
          {
            title: '第11条（個人情報の取扱い）',
            body: '運営者は、利用者の個人情報を、別途定める「プライバシーポリシー」に従って取り扱います。'
          },
          {
            title: '第12条（退会）',
            body: '・一般ユーザーはマイページから、サロンオーナーはダッシュボードから、いつでも退会できます。\n・退会後は、ログインできなくなります。退会したサロンの掲載は非公開になります。\n・退会後も、予約履歴等の一部のデータは、運営上必要な範囲で一定期間保持されます。詳細は「プライバシーポリシー」をご確認ください。'
          },
          {
            title: '第13条（反社会的勢力の排除）',
            body: '利用者は、自らが暴力団、暴力団関係者その他の反社会的勢力に該当せず、将来にわたっても該当しないことを表明し、保証するものとします。該当することが判明した場合、運営者は、事前の通知なく、利用の停止または登録の抹消を行うことができます。'
          },
          {
            title: '第14条（規約の変更）',
            body: '運営者は、必要に応じて本規約を変更することがあります。変更後の規約は、本ページに掲載した時点から効力を生じます。重要な変更は、メール等で利用者にお知らせします。変更後も本サービスを継続して利用した場合、変更後の規約に同意したものとみなします。'
          },
          {
            title: '第15条（準拠法・管轄裁判所）',
            body: '本規約は日本法に準拠します。本サービスに関して紛争が生じた場合は、運営者の本店所在地を管轄する地方裁判所を第一審の専属的合意管轄裁判所とします。'
          },
        ].map(section => (
          <div key={section.title} style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111', marginBottom: 10 }}>{section.title}</h2>
            <p style={{ fontSize: 13, color: '#555', lineHeight: 2.0, whiteSpace: 'pre-line' }}>{section.body}</p>
          </div>
        ))}

        <div style={{ borderTop: '1px solid #DBDBDB', paddingTop: 24, marginTop: 40 }}>
          <p style={{ fontSize: 12, color: '#737373' }}>運営者：{OPERATOR_NAME}（サービス名：{SERVICE_NAME}）</p>
          <p style={{ fontSize: 12, color: '#737373', marginTop: 4 }}>お問い合わせ：{CONTACT_EMAIL}</p>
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