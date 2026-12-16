'use client'
import Link from 'next/link'
import { CONTACT_EMAIL } from '@/lib/legal'

const grad = 'linear-gradient(45deg,#F77737,#E1306C,#833AB4,#5851DB)'
const gradText: any = { background: grad, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }
const card: any = { background: 'white', borderRadius: 16, border: '1px solid #DBDBDB', padding: '24px 28px', marginBottom: 16 }
const stepNum: any = { width: 32, height: 32, borderRadius: '50%', background: grad, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: 'white', flexShrink: 0 }
const sectionTitle: any = { fontSize: 18, fontWeight: 700, color: '#111', marginBottom: 16, marginTop: 40, display: 'flex', alignItems: 'center', gap: 10 }
const badge: any = { display: 'inline-block', background: grad, color: 'white', fontSize: 11, fontWeight: 700, borderRadius: 20, padding: '2px 12px' }
const tip: any = { background: '#FFF8F0', border: '1px solid #F7773733', borderRadius: 10, padding: '12px 16px', fontSize: 12, color: '#B85C00', lineHeight: 1.8, marginTop: 10 }
const warn: any = { background: '#FFF0F3', border: '1px solid #E1306C33', borderRadius: 10, padding: '12px 16px', fontSize: 12, color: '#C0003A', lineHeight: 1.8, marginTop: 10 }

export default function UserManualPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA' }}>
      <div style={{ background: '#333', color: '#ccc', fontSize: 11, textAlign: 'center', padding: '5px 0' }}>
        美容サロンの検索・予約サイト｜Salon de beauty
      </div>
      <header className="sp-header" style={{ background: 'white', borderBottom: '1px solid #DBDBDB', padding: '0 32px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link href="/" style={{ fontSize: 20, fontWeight: 700, textDecoration: 'none', ...gradText }}>Salon de beauty</Link>
        <Link href="/guide" style={{ fontSize: 12, color: '#737373', textDecoration: 'none' }}>ご利用ガイドへ</Link>
      </header>

      <div className="sp-content-main" style={{ maxWidth: 760, margin: '0 auto', padding: '40px 32px 80px' }}>
        {/* ヘッダー */}
        <div style={{ marginBottom: 40 }}>
          <div style={{ ...badge, marginBottom: 12 }}>ユーザー向け</div>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, lineHeight: 1.3, ...gradText }}>ユーザーマニュアル</h1>
          <p style={{ fontSize: 13, color: '#737373', lineHeight: 1.8 }}>Salon de beautyの使い方を詳しくご説明します。サロンの検索から予約、マイページの管理まで、すべての機能をご確認いただけます。</p>
          <div style={{ background: 'white', border: '1px solid #DBDBDB', borderRadius: 12, padding: '16px 20px', marginTop: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#333', marginBottom: 10 }}>目次</div>
            {[
              ['1. アカウント登録・ログイン', '#account'],
              ['2. サロンを検索する', '#search'],
              ['3. サロン詳細ページ', '#salon-detail'],
              ['4. 予約の流れ', '#booking'],
              ['5. マイページの使い方', '#mypage'],
              ['6. よくある質問', '#faq'],
            ].map(([label, href]) => (
              <a key={href} href={href} style={{ display: 'block', fontSize: 13, color: '#E1306C', textDecoration: 'none', marginBottom: 6, paddingLeft: 12 }}>→ {label}</a>
            ))}
          </div>
        </div>

        {/* 1. アカウント登録・ログイン */}
        <div id="account" style={sectionTitle}>
          <span style={{ ...badge }}>1</span>
          <span>アカウント登録・ログイン</span>
        </div>

        {[
          {
            n: 1, title: '新規登録（メールアドレス）',
            body: 'トップページ右上の「ログイン」ボタン、またはヘッダーのログインパネルから「新規登録」を選択します。\nメールアドレス・パスワード・お名前（表示名）を入力して登録ボタンを押すと、確認メールが届きます。メール内のリンクをクリックして登録完了です。'
          },
          {
            n: 2, title: '新規登録（Googleアカウント）',
            body: 'ログインパネルの「Googleで続ける」ボタンをクリックすると、Googleアカウントで簡単に登録・ログインできます。メール確認は不要で、すぐにご利用いただけます。'
          },
          {
            n: 3, title: 'ログイン',
            body: 'すでにアカウントをお持ちの場合は、トップページのログインパネルにメールアドレスとパスワードを入力してログインしてください。Googleアカウントで登録された方は「Googleで続ける」をお使いください。'
          },
        ].map(s => (
          <div key={s.n} style={{ ...card, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={stepNum}>{s.n}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 6 }}>{s.title}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8, whiteSpace: 'pre-line' }}>{s.body}</div>
            </div>
          </div>
        ))}
        <div style={tip}>💡 パスワードは8文字以上を推奨します。登録メールが届かない場合は迷惑メールフォルダをご確認ください。</div>

        {/* 2. サロン検索 */}
        <div id="search" style={sectionTitle}>
          <span style={badge}>2</span>
          <span>サロンを検索する</span>
        </div>

        {[
          {
            n: 1, title: 'キーワード検索',
            body: 'トップページの検索バーにサロン名や地名などのキーワードを入力して検索できます。部分一致で検索されるため、一部のキーワードでも見つかります。'
          },
          {
            n: 2, title: 'エリアで絞り込む',
            body: '「地域」プルダウンから地方→都道府県→エリアの順に選択することで、特定のエリアのサロンに絞り込めます。例：関東 → 東京都 → 渋谷・恵比寿エリア'
          },
          {
            n: 3, title: 'ジャンルで絞り込む',
            body: '「ジャンル」プルダウンから美容室・ネイル・リラクゼーション・美容脱毛など、サービスのジャンルで絞り込めます。「サブジャンル」でさらに詳しく絞り込むことも可能です。'
          },
          {
            n: 4, title: '検索結果を確認する',
            body: '検索結果はカード形式で表示されます。サロン写真・名前・エリア・説明文・評価が一覧で確認できます。気になるサロンのカードをクリックするとサロン詳細ページへ移動します。'
          },
        ].map(s => (
          <div key={s.n} style={{ ...card, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={stepNum}>{s.n}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 6 }}>{s.title}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>{s.body}</div>
            </div>
          </div>
        ))}
        <div style={tip}>💡 最近閲覧したサロンはブラウザに保存され、次回アクセス時に素早く見つけることができます。</div>

        {/* 3. サロン詳細 */}
        <div id="salon-detail" style={sectionTitle}>
          <span style={badge}>3</span>
          <span>サロン詳細ページ</span>
        </div>

        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 12 }}>タブ別の確認できる情報</div>
          {[
            { tab: '情報タブ', desc: 'サロンの概要・設備・営業時間・支払い方法を確認できます。' },
            { tab: 'スタイルタブ', desc: 'メニュー一覧（価格・所要時間）と施術例の写真を確認できます。初回限定メニューにはバッジが表示されます。' },
            { tab: '予約タブ', desc: '実際の予約操作はこちらから。メニュー・スタイリスト・日時を選んで予約申請できます。' },
            { tab: 'スタイリストタブ', desc: 'スタッフのプロフィール・経歴・Instagramリンクを確認できます。' },
          ].map(item => (
            <div key={item.tab} style={{ display: 'flex', gap: 12, marginBottom: 10, alignItems: 'flex-start' }}>
              <div style={{ background: grad, color: 'white', fontSize: 11, fontWeight: 700, borderRadius: 6, padding: '2px 10px', flexShrink: 0, marginTop: 1 }}>{item.tab}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7 }}>{item.desc}</div>
            </div>
          ))}
        </div>
        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 8 }}>サロンをブロックする</div>
          <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>サロン詳細ページの「このサロンをブロック」ボタンをクリックすると、検索結果にそのサロンが表示されなくなります。誤ってブロックした場合は同じボタンで解除できます。</div>
        </div>

        {/* 4. 予約の流れ */}
        <div id="booking" style={sectionTitle}>
          <span style={badge}>4</span>
          <span>予約の流れ</span>
        </div>

        {[
          {
            n: 1, title: 'メニューを選ぶ',
            body: 'サロン詳細の「予約」タブからメニューを選択します。価格・所要時間が表示されています。「初回限定」バッジがついているメニューは初めてのご利用の方のみ選択できます。'
          },
          {
            n: 2, title: 'スタイリストを選ぶ',
            body: 'ご希望のスタイリストを選択します。「指名なし（おまかせ）」も選択可能です。スタイリストによって空き状況が異なります。'
          },
          {
            n: 3, title: '日時を選ぶ',
            body: 'カレンダーから希望日を選択すると、空き時間枠が表示されます。グレーアウトされた枠は予約不可です。予約受付締め切り時間を過ぎた枠は選択できません。'
          },
          {
            n: 4, title: '詳細を入力して予約申請',
            body: '希望内容（テキスト）やイメージ画像をアップロードできます（任意）。内容を確認して「予約を申請する」ボタンを押すと申請完了です。確認メールが届きます。'
          },
          {
            n: 5, title: '承認を待つ',
            body: 'サロンが予約を確認して承認すると、確定メールが届きます。申請から3日以内に承認がない場合は自動的にキャンセル（期限切れ）となります。'
          },
        ].map(s => (
          <div key={s.n} style={{ ...card, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={stepNum}>{s.n}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 6 }}>{s.title}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>{s.body}</div>
            </div>
          </div>
        ))}

        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 8 }}>事前決済（カード払い）について</div>
          <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>事前決済（オンライン決済）は、現在は実施していません。今後、開始した場合は、事前決済を利用するサロンのみ、予約時にクレジットカード情報の入力が必要になります。予約申請時にカード情報を認証（仮押さえ）し、サロンが予約を承認した時点で決済が確定します。キャンセルの場合は決済は発生しません。開始する際は、事前にご案内します。</div>
          <div style={tip}>💡 事前決済の開始後も、カード情報はStripeによって安全に管理されます。当サービスがカード情報を保持することはありません。</div>
        </div>

        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 8 }}>Googleカレンダーへ追加する</div>
          <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>予約が確定したら、マイページの確定済み予約カードにある「Googleカレンダーに追加」ボタンをクリックすると、予約内容をカレンダーに登録できます。</div>
        </div>

        <div style={warn}>⚠️ 予約申請後にサロンが満席の場合など、サロン側がキャンセルすることがあります。その際はメールにてお知らせします。</div>

        {/* 5. マイページ */}
        <div id="mypage" style={sectionTitle}>
          <span style={badge}>5</span>
          <span>マイページの使い方</span>
        </div>

        {[
          {
            n: 1, title: '予約一覧を確認する',
            body: 'ログイン後、ヘッダーの「マイページ」からアクセスできます。\n\n■ 進行中の予約\n・申請中：サロンの承認待ち\n・確定：予約確定済み\n\n■ 過去の予約\n・完了・キャンセル・期限切れの予約履歴を確認できます。'
          },
          {
            n: 2, title: '予約をキャンセルする',
            body: '申請中または確定済みの予約は、マイページからキャンセルできます。予約カードの「キャンセル」ボタンを押すと確認ダイアログが表示されます。キャンセル後の取り消しはできません。'
          },
          {
            n: 3, title: '予約をシェアする',
            body: '施術完了後は、マイページの過去予約から「X」または「Instagram」のシェアボタンでSNSに投稿できます。'
          },
          {
            n: 4, title: '退会する',
            body: 'マイページ下部の「退会する」から退会手続きができます。退会後はログインができなくなりますが、予約履歴等のデータは規約に従い運営側で保持されます。'
          },
        ].map(s => (
          <div key={s.n} style={{ ...card, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={stepNum}>{s.n}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 6 }}>{s.title}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8, whiteSpace: 'pre-line' }}>{s.body}</div>
            </div>
          </div>
        ))}

        {/* FAQ */}
        <div id="faq" style={sectionTitle}>
          <span style={badge}>6</span>
          <span>よくある質問</span>
        </div>

        {[
          { q: 'メールアドレスを変更したい', a: '現在、マイページからのメールアドレス変更には対応しておりません。変更をご希望の場合はお問い合わせください。' },
          { q: 'パスワードを忘れた', a: 'ログイン画面の「パスワードを忘れた方」リンクからパスワードの再設定メールを送信できます。' },
          { q: '予約確認メールが届かない', a: '迷惑メールフォルダをご確認ください。それでも届かない場合はマイページで予約状況を直接ご確認いただけます。' },
          { q: '予約のキャンセル料はかかりますか？', a: 'Salon de beautyとしてのキャンセル料は設定していませんが、サロンによって独自のキャンセルポリシーがある場合があります。詳細は各サロンにご確認ください。' },
          { q: '「現在ネット予約は受け付けていません」と表示されて、予約できません', a: 'そのサロンが、ネット予約の受付を一時的に停止しています。サロンの情報はご覧いただけます。ご予約は、サロンへ直接お問い合わせください。すでに予約済みの方の予約は、そのまま有効です。' },
          { q: '同じ日に複数の予約はできますか？', a: 'システム上は同日の複数予約が可能ですが、時間が重複する予約はご注意ください。' },
          { q: '申請から3日経ってもサロンから連絡がない', a: '3日（72時間）以内にサロンが承認しない場合、予約は自動的に「期限切れ」となります。別の日程や別サロンでの予約をお試しください。' },
          { q: 'ブロックしたサロンを元に戻したい', a: 'サロン詳細ページに直接アクセスし、「ブロックを解除する」ボタンをクリックしてください。' },
          { q: '使い方がわからない・困ったことがある', a: 'お問い合わせフォームまたはメールにてご連絡ください。できる限り迅速にご対応いたします。' },
        ].map(item => (
          <div key={item.q} style={{ marginBottom: 12, background: 'white', borderRadius: 12, border: '1px solid #DBDBDB', padding: '16px 20px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#E1306C', marginBottom: 8 }}>Q. {item.q}</div>
            <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>A. {item.a}</div>
          </div>
        ))}

        <div style={{ borderTop: '1px solid #DBDBDB', paddingTop: 24, marginTop: 40 }}>
          <p style={{ fontSize: 13, color: '#737373' }}>その他のご不明点はメールにてお問い合わせください。</p>
          <p style={{ fontSize: 13, color: '#737373', marginTop: 4 }}>お問い合わせ：{CONTACT_EMAIL}</p>
          <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/manual/salon" style={{ fontSize: 12, color: '#E1306C', textDecoration: 'none', border: '1px solid #E1306C33', borderRadius: 8, padding: '6px 14px' }}>サロン向けマニュアル →</Link>
            <Link href="/guide" style={{ fontSize: 12, color: '#737373', textDecoration: 'none', border: '1px solid #DBDBDB', borderRadius: 8, padding: '6px 14px' }}>ご利用ガイドへ</Link>
          </div>
        </div>
      </div>

      <footer className="sp-footer" style={{ background: '#222', color: '#999', padding: '24px 32px', textAlign: 'center' }}>
        <div style={{ fontSize: 11, color: '#555', marginBottom: 12 }}>
          <Link href="/terms" style={{ color: '#777', textDecoration: 'none', margin: '0 12px' }}>利用規約</Link>
          <Link href="/privacy" style={{ color: '#777', textDecoration: 'none', margin: '0 12px' }}>プライバシーポリシー</Link>
          <Link href="/guide" style={{ color: '#777', textDecoration: 'none', margin: '0 12px' }}>ご利用ガイド</Link>
          <Link href="/manual/user" style={{ color: '#777', textDecoration: 'none', margin: '0 12px' }}>ユーザーマニュアル</Link>
          <Link href="/manual/salon" style={{ color: '#777', textDecoration: 'none', margin: '0 12px' }}>サロンマニュアル</Link>
        </div>
        <div style={{ fontSize: 11, color: '#555' }}>© 2026 Salon de beauty. All rights reserved.</div>
      </footer>
    </div>
  )
}
