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
const tabBadge = (label: string) => (
  <span style={{ background: '#F3F3F3', border: '1px solid #DBDBDB', color: '#333', fontSize: 11, fontWeight: 700, borderRadius: 6, padding: '2px 10px', marginRight: 8 }}>{label}</span>
)

export default function SalonManualPage() {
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
          <div style={{ ...badge, marginBottom: 12 }}>サロンオーナー向け</div>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, lineHeight: 1.3, ...gradText }}>サロン運営マニュアル</h1>
          <p style={{ fontSize: 13, color: '#737373', lineHeight: 1.8 }}>ダッシュボードの各機能の使い方を詳しくご説明します。掲載申請から予約管理・売上確認まで、運営に必要なすべての操作をご確認いただけます。</p>
          <div style={{ background: 'white', border: '1px solid #DBDBDB', borderRadius: 12, padding: '16px 20px', marginTop: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#333', marginBottom: 10 }}>目次</div>
            {[
              ['1. 掲載申請と審査', '#apply'],
              ['2. サロン基本情報の設定', '#salon-info'],
              ['3. メニューの管理', '#menus'],
              ['4. スタイリストの管理', '#stylists'],
              ['5. 写真のアップロード', '#photos'],
              ['6. 営業時間・休業日の設定', '#schedule'],
              ['7. 予約の管理', '#reservations'],
              ['8. ユーザー管理', '#users'],
              ['9. 事前決済（現在は未実施）', '#payment'],
              ['10. Googleカレンダー連携', '#calendar'],
              ['11. 売上・統計', '#stats'],
              ['12. よくある質問', '#faq'],
            ].map(([label, href]) => (
              <a key={href} href={href} style={{ display: 'block', fontSize: 13, color: '#E1306C', textDecoration: 'none', marginBottom: 6, paddingLeft: 12 }}>→ {label}</a>
            ))}
          </div>
        </div>

        {/* 1. 掲載申請 */}
        <div id="apply" style={sectionTitle}>
          <span style={badge}>1</span>
          <span>掲載申請と審査</span>
        </div>

        {[
          {
            n: 1, title: '掲載申請の流れ',
            body: 'トップページの「掲載申請はこちら（無料）」ボタンから申請ページへ進みます。\n新規登録ページで「サロン掲載を申請する」タブを選択し、以下の情報を入力してください。\n\n・サロン名\n・電話番号\n・担当者氏名\n・メールアドレス・パスワード\n・個人 / 法人の選択\n・利用規約・プライバシーポリシーへの同意'
          },
          {
            n: 2, title: '審査について',
            body: '申請後、運営者がサロン情報を確認します。審査中はダッシュボードにアクセスできますが、掲載（公開）は承認後に開始されます。\n\n審査結果はメールでお知らせします。\n・承認：掲載開始のご案内メール\n・否認：理由を記載したメールをお送りします'
          },
          {
            n: 3, title: '審査中にできること',
            body: '審査の結果を待つ間も、ダッシュボードからサロン情報・メニュー・スタイリスト・写真の登録を進めることができます。承認後すぐに公開できるよう、事前に準備しておくことをおすすめします。'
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
        <div style={tip}>💡 サロンの掲載料は、ずっと無料です。ベータ期間中は、現在のすべての機能を無料でご利用いただけます。今後、有料サービスを開始する際は、予約受付などの機能が有料プランの対象になる予定です。その場合も、掲載自体は無料で続けられ、有料プランへの加入は任意です。開始する前には、事前にメールでご案内します。</div>

        {/* 2. サロン基本情報 */}
        <div id="salon-info" style={sectionTitle}>
          <span style={badge}>2</span>
          <span>サロン基本情報の設定</span>
        </div>

        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 12 }}>ダッシュボード →「サロン情報」タブ</div>
          {[
            { label: 'サロン名・説明文', desc: 'サロン名と紹介文を入力します。検索結果カードにも表示されるため、魅力が伝わる文章をご記入ください。' },
            { label: 'ジャンル・エリア', desc: '提供するサービスのジャンル（美容室・ネイル・リラクゼーション等）と、サロンのエリアを設定します。これらは検索フィルターに反映されます。' },
            { label: '住所・アクセス', desc: '住所を入力します。アクセス情報（最寄り駅など）はユーザーに表示されます。' },
            { label: '電話番号・Instagram URL', desc: 'ユーザーに表示される連絡先とSNSリンクです。' },
            { label: '予約受付締め切り時間', desc: '例えば「2」と設定すると、施術2時間前以降の時間枠は予約できなくなります。' },
            { label: '設備・支払い方法', desc: 'クレジットカード可否・駐車場・キッズスペースなどの設備情報を設定します。' },
            { label: '営業時間', desc: '曜日ごとの開店・閉店時間を設定します（後述の「営業時間・休業日」セクションも参照）。' },
            { label: '銀行口座', desc: '事前決済を利用する場合に、売上の振込に使用する口座情報です。事前決済は現在は未実施のため、現時点では、登録しなくても構いません。' },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', gap: 12, marginBottom: 10, alignItems: 'flex-start' }}>
              <div style={{ background: '#F3F3F3', border: '1px solid #DBDBDB', color: '#333', fontSize: 11, fontWeight: 700, borderRadius: 6, padding: '2px 10px', flexShrink: 0, marginTop: 1, whiteSpace: 'nowrap' }}>{item.label}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7 }}>{item.desc}</div>
            </div>
          ))}
          <div style={tip}>💡 「プレビュー」タブでユーザーに表示されるサロンページを確認できます。公開前に必ずご確認ください。</div>
        </div>

        {/* 3. メニュー */}
        <div id="menus" style={sectionTitle}>
          <span style={badge}>3</span>
          <span>メニューの管理</span>
        </div>

        {[
          {
            n: 1, title: 'メニューの追加',
            body: 'ダッシュボードの「メニュー」タブで「＋メニューを追加」ボタンをクリックします。\n以下の項目を入力してください。\n\n・メニュー名\n・価格（円）\n・所要時間（分）\n・説明文（任意）\n・初回限定フラグ（初回のユーザーのみ表示）'
          },
          {
            n: 2, title: 'メニューの編集・削除',
            body: '既存メニューの「編集」ボタンから内容を変更できます。「削除」ボタンで削除できますが、該当メニューで申請中・確定済みの予約がある場合は影響が出る可能性があるためご注意ください。'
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
        <div style={tip}>💡 メニューの所要時間は予約枠の計算に使用されます。施術時間に余裕を持たせて設定することをおすすめします。</div>

        {/* 4. スタイリスト */}
        <div id="stylists" style={sectionTitle}>
          <span style={badge}>4</span>
          <span>スタイリストの管理</span>
        </div>

        {[
          {
            n: 1, title: 'スタイリストの追加',
            body: '「スタイリスト」タブで「＋スタイリストを追加」から登録します。\n\n・名前（表示名）\n・役職・肩書き\n・経歴・自己紹介\n・InstagramアカウントURL（任意）\n・プロフィール写真'
          },
          {
            n: 2, title: '週次スケジュールの設定',
            body: '各スタイリストの勤務曜日と時間帯を設定します。曜日ごとに「出勤」「休み」を切り替え、出勤日の対応可能時間を入力してください。これが予約枠の基準になります。'
          },
          {
            n: 3, title: 'スポットのブロック（臨時休暇）',
            body: '特定の日のみ休みや時間帯をブロックしたい場合は「ブロック追加」から設定できます。\n\n・終日ブロック：その日は予約不可\n・時間帯ブロック：指定した時間帯は予約不可'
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

        {/* 5. 写真 */}
        <div id="photos" style={sectionTitle}>
          <span style={badge}>5</span>
          <span>写真のアップロード</span>
        </div>

        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 12 }}>「写真」タブからアップロード</div>
          <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8, marginBottom: 12 }}>サロンページに表示される写真を管理します。写真は以下の2カテゴリに分かれています。</div>
          {[
            { label: 'サロン写真', desc: '店内・外観・施術例などの写真。最初の1枚がサロンカードのメイン画像になります。' },
            { label: 'スタイリスト写真', desc: '各スタイリストの施術例・作品画像。スタイリスト一覧ページに表示されます。' },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', gap: 12, marginBottom: 10, alignItems: 'flex-start' }}>
              <div style={{ background: '#F3F3F3', border: '1px solid #DBDBDB', color: '#333', fontSize: 11, fontWeight: 700, borderRadius: 6, padding: '2px 10px', flexShrink: 0, marginTop: 1 }}>{item.label}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7 }}>{item.desc}</div>
            </div>
          ))}
          <div style={tip}>💡 高品質な写真を多く掲載することで、予約率の向上が期待できます。JPEG・PNG・WebP形式に対応しています。</div>
        </div>

        {/* 6. 営業時間・休業日 */}
        <div id="schedule" style={sectionTitle}>
          <span style={badge}>6</span>
          <span>営業時間・休業日の設定</span>
        </div>

        {[
          {
            n: 1, title: '通常の営業時間',
            body: '「サロン情報」タブの営業時間セクションで、曜日ごとの開店・閉店時間を設定します。定休日は「休み」に設定してください。スタイリストの個別スケジュールと組み合わせて空き枠が計算されます。'
          },
          {
            n: 2, title: '例外日の設定（臨時休業・特別営業時間）',
            body: '「サロン情報」タブの例外日セクションで、特定の日の営業状況を上書きできます。\n\n・臨時休業：その日は全予約不可\n・特別営業時間：通常と異なる時間帯で営業する場合\n\n例：年末年始、祝日、イベント日など'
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

        {/* 7. 予約管理 */}
        <div id="reservations" style={sectionTitle}>
          <span style={badge}>7</span>
          <span>予約の管理</span>
        </div>

        {[
          {
            n: 1, title: '予約一覧の確認',
            body: '「予約管理」タブで全予約の一覧を確認できます。ステータスごとに色で区別されています。\n\n・申請中（黄）：ユーザーからの申請待ち\n・確定（緑）：承認済み\n・キャンセル（グレー）：キャンセル済み\n・期限切れ（グレー）：3日以内に未承認\n・完了（青）：施術終了'
          },
          {
            n: 2, title: '予約を承認する',
            body: '申請中の予約カードの「承認する」ボタンをクリックすると予約が確定します。ユーザーに確定メールが自動送信されます。\n\n事前決済は、現在は未実施です。開始後は、事前決済を利用する予約で、承認時に決済が確定します。'
          },
          {
            n: 4, title: 'ネット予約の受付を停止・再開する',
            body: 'ダッシュボード →「サロン情報」タブの一番上にある「ネット予約の受付」で、新規のネット予約の受付を、ON/OFFできます。\n\n【受付を停止する】\n「受付を停止する」を押すと、確認のダイアログが出ます。「受付を停止する」を押すと、停止します。\n・お客様は、新しい予約を入れられなくなります\n・サロンの掲載は残り、サロンのページには「現在ネット予約は受け付けていません」と表示されます。一覧にも「ネット予約停止中」と表示されます\n・サーバー側でも、新規の予約を受け付けません\n\n【すでに入っている予約】\n受付を停止しても、すでに入っている予約はキャンセルされません。予約はそのまま有効です。承認・キャンセルなどの操作も、通常どおり行えます。お客様のキャンセルも、これまでどおりできます。\n\n【受付を再開する】\n「受付を再開する」を押すと、すぐに、新規の予約を受け付けます。\n\n【登録のときの設定】\nサロンの新規登録のとき（登録画面と、サロン情報の初回の登録）にも、受付のON/OFFを選べます。OFFで登録しても、サロンの掲載はできます（新規の予約だけ、受け付けません）。あとから、上の方法で、いつでも切り替えられます。\n\n長期のお休みや、予約が埋まったときなどにご利用ください。特定の日だけ休みにする場合は、「臨時休業」の設定も使えます。'
          },
          {
            n: 3, title: '予約をキャンセルする',
            body: '確定済みまたは申請中の予約に対して「キャンセル」ボタンでキャンセルできます。ユーザーにキャンセル通知メールが送信されます。\n\n事前決済は、現在は未実施です。開始後は、事前決済を利用する予約で、キャンセル時に決済の認証が解除されます。'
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
        <div style={warn}>⚠️ 申請から3日（72時間）以内に承認しない場合、予約は自動的に「期限切れ」となります。定期的に予約管理タブをご確認ください。</div>

        {/* 8. ユーザー管理 */}
        <div id="users" style={sectionTitle}>
          <span style={badge}>8</span>
          <span>ユーザー管理</span>
        </div>

        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 12 }}>「ユーザー」タブ</div>
          {[
            { label: 'ユーザー一覧', desc: 'サロンに予約・来店したユーザーの一覧を確認できます。' },
            { label: 'メール送信', desc: '特定のユーザーに直接メールを送信できます。施術後のフォローアップなどにご活用ください。' },
            { label: 'ユーザーのブロック', desc: '迷惑行為をするユーザーをブロックできます。ブロックされたユーザーはサロンへの予約ができなくなります。' },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', gap: 12, marginBottom: 10, alignItems: 'flex-start' }}>
              <div style={{ background: '#F3F3F3', border: '1px solid #DBDBDB', color: '#333', fontSize: 11, fontWeight: 700, borderRadius: 6, padding: '2px 10px', flexShrink: 0, marginTop: 1 }}>{item.label}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7 }}>{item.desc}</div>
            </div>
          ))}
        </div>

        {/* 9. 事前決済 */}
        <div id="payment" style={sectionTitle}>
          <span style={badge}>9</span>
          <span>事前決済（現在は未実施）</span>
        </div>

        {[
          {
            n: 1, title: '事前決済を有効にする',
            body: '事前決済は、現在は実施していません。任意でご利用いただく機能で、開始する際は、条件（決済手数料など）を、事前にご案内します。現在は、ダッシュボードの「サロン情報」タブにある「事前決済」の項目は、操作できない状態（「現在は未実施です」の表示）です。開始後は、このトグルをオンにすると、予約申請時にユーザーのクレジットカード認証が必要になります。利用する場合のみ、決済手数料などが決済額から差し引かれます。'
          },
          {
            n: 2, title: '決済の流れ（開始後の予定）',
            body: '① ユーザーが予約申請 → カード情報を入力（認証のみ、引き落とし未確定）\n② サロンが予約を承認 → Stripeで決済確定（引き落とし実行）\n③ サロンがキャンセル or 期限切れ → 認証解除（引き落としなし）'
          },
          {
            n: 3, title: '売上の精算',
            body: '事前決済を利用した予約の売上は、決済手数料などを決済額から差し引いた金額を、登録の銀行口座へ振り込む予定です。手数料などの条件や、振込の時期は、事前決済の開始時に、事前にご案内します。'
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
        <div style={tip}>💡 事前決済は、現在は未実施です。任意でご利用いただく機能で、開始する際に、条件を事前にご案内します。事前決済を利用すると、無断キャンセルのリスクを低減できます。</div>

        {/* 10. Googleカレンダー */}
        <div id="calendar" style={sectionTitle}>
          <span style={badge}>10</span>
          <span>Googleカレンダー連携</span>
        </div>

        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 12 }}>設定方法</div>
          <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>ダッシュボードの「予約管理」タブ、または「サロン情報」タブ上部にある「Googleカレンダーと連携」ボタンをクリックし、Googleアカウントで認証します。</div>
          <div style={{ marginTop: 12, fontSize: 13, color: '#555', lineHeight: 1.8 }}>連携後は、予約が承認されるたびに自動でGoogleカレンダーに予定が追加されます。カレンダーには以下の情報が記録されます。</div>
          <ul style={{ fontSize: 13, color: '#555', lineHeight: 2, marginTop: 8, paddingLeft: 20 }}>
            <li>ユーザー名</li>
            <li>メニュー名・所要時間</li>
            <li>スタイリスト名</li>
            <li>ユーザーの希望メモ</li>
          </ul>
          <div style={tip}>💡 連携は任意です。解除する場合はGoogleアカウントのセキュリティ設定から当アプリのアクセス権を削除してください。</div>
        </div>

        {/* 11. 統計 */}
        <div id="stats" style={sectionTitle}>
          <span style={badge}>11</span>
          <span>売上・統計</span>
        </div>

        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 12 }}>「統計」タブで確認できる情報</div>
          {[
            { label: '申請中の予約数', desc: '承認待ちの予約件数。定期的に確認して期限切れを防いでください。' },
            { label: '今月の予約数', desc: '当月に確定した予約件数の合計。' },
            { label: '予約承認率', desc: '申請された予約のうち承認した割合。高いほどユーザーの信頼につながります。' },
            { label: '今月の売上', desc: '完了した予約のメニュー価格の合計です。' },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', gap: 12, marginBottom: 10, alignItems: 'flex-start' }}>
              <div style={{ background: '#F3F3F3', border: '1px solid #DBDBDB', color: '#333', fontSize: 11, fontWeight: 700, borderRadius: 6, padding: '2px 10px', flexShrink: 0, marginTop: 1 }}>{item.label}</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7 }}>{item.desc}</div>
            </div>
          ))}
          <div style={{ marginTop: 16, fontSize: 14, fontWeight: 700, color: '#111', marginBottom: 8 }}>月次売上CSVエクスポート</div>
          <div style={{ fontSize: 13, color: '#555', lineHeight: 1.8 }}>「予約管理」タブ上部の「CSVダウンロード」ボタンから、月ごとの予約・売上データをCSV形式でダウンロードできます。経理・帳簿管理にご活用ください。</div>
        </div>

        {/* FAQ */}
        <div id="faq" style={sectionTitle}>
          <span style={badge}>12</span>
          <span>よくある質問</span>
        </div>

        {[
          { q: '審査はどのくらいかかりますか？', a: '通常1〜3営業日以内にメールでご連絡します。審査中もダッシュボードにアクセスして情報の登録を進めていただけます。' },
          { q: 'スタイリストを登録しないと予約を受け付けられませんか？', a: 'スタイリストの登録がない場合、ユーザーは「おまかせ」でのみ予約申請できます。スタイリスト指名を可能にするには、事前にスタイリストを登録してください。' },
          { q: '新しい予約だけ、一時的に止めたい', a: 'ダッシュボード →「サロン情報」タブの「ネット予約の受付」で、停止できます。停止中も、サロンの掲載は残り、すでに入っている予約は、そのまま有効です（キャンセルされません）。' },
          { q: '掲載を一時的に停止したい', a: '現在、サロン側から掲載そのものを一時停止する機能は提供していません。新しい予約だけを止めたい場合は、上の「ネット予約の受付」をご利用ください。掲載の停止が必要な場合はお問い合わせください。' },
          { q: '退会・掲載取り下げをしたい', a: 'ダッシュボード下部の「退会する」から手続きができます。または運営までメールにてご連絡ください。' },
          { q: '予約のリマインドは自動で送られますか？', a: '現在、自動リマインド機能は提供していません。ユーザーへの個別メールはユーザー管理タブからご利用ください。' },
          { q: 'メニュー価格を税込みで表示したい', a: 'メニュー価格は入力した金額がそのまま表示されます。税込み表記をご希望の場合は税込み金額を入力してください。' },
          { q: 'Googleカレンダーとの連携を解除したい', a: 'Googleアカウントの「セキュリティ」→「サードパーティアプリ」からSalon de beautyのアクセスを削除してください。' },
          { q: '操作方法がわからない・バグを発見した', a: 'お問い合わせメールにてご連絡ください。スクリーンショットなどの情報をお送りいただくとスムーズです。' },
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
            <Link href="/manual/user" style={{ fontSize: 12, color: '#E1306C', textDecoration: 'none', border: '1px solid #E1306C33', borderRadius: 8, padding: '6px 14px' }}>ユーザー向けマニュアル →</Link>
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
