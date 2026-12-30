# CalPlog

食材と分量から、1日のカロリーとタンパク質を計算するアプリです。

[技術選定メモ](docs/tech-stack.md) · [リニューアルの実装順](https://github.com/o-kabe12/calplog/issues/28)

## 開発を始める

開発環境は Node.js 24 LTS（.nvmrc は 24.24.0）、pnpm 11.25.0（package.json の packageManager で固定）です。nvm を使う場合は、リポジトリ直下で次を実行します。

```sh
nvm install
nvm use
node --version
corepack enable pnpm
pnpm --version
pnpm install --frozen-lockfile
pnpm dev
```

Corepack が利用できない場合は [pnpm のインストール手順](https://pnpm.io/installation) に従い、11.25.0 を用意してください。すでに指定版を使える場合は `corepack enable pnpm` を省略できます。npm で開発していた場合は開発サーバーを停止し、旧 `node_modules` をプロジェクト外へ退避してからインストールしてください。

[ホーム](http://localhost:3000) を開き、「食事を追加」から食材を検索するか、「直接入力」で食材名・基準・カロリー・タンパク質・今回の分量を入力して「追加する」を押します。「完了」でホームに戻ると合計を確認できます。追加直後は「元に戻す」で取り消せます。明細を押すと、分量の変更や削除ができます。ゲストの計算とビルドは Firebase の接続設定なしで確認できます。ログインとクラウド保存を試す場合は以下を設定してください。

ログイン後は「マイページ」→「マイ食材」から商品を登録・編集・削除できます。ここで登録しても食事には追加されません。「直接入力」から登録する場合は、栄養成分の基準と今回の分量を分けて入力します。黄色の星はお気に入りで、マイ食材への登録とは独立しています。

食事追加シートでは、履歴・お気に入りの「＋」で表示中の分量を追加し、食材名から量を調整できます。検索結果にもマイ食材が表示されます。商品の編集・削除や基準重量の変更で過去の食事記録は変わりません。

## 食材検索と分量

ホームの虫眼鏡から食品名や食品番号で検索できます。「鶏むね 焼き」のような複数語にも対応します。ご飯は g と杯、卵は g と個、納豆は g とパックを切り替えられます。1単位の重量は入力欄で変更できます。

文部科学省「日本食品標準成分表（八訂）増補2023年」の第2章を加工して利用しています。[出典・利用条件・再生成手順と換算根拠](docs/foods.md) を参照してください。

## Googleログインと開発用Firebase

Firebase Authentication の Google ログインを使います。接続設定がない環境でもゲストとして計算できます。

1. 開発用 Firebase プロジェクトにウェブアプリを登録し、Authentication のログイン方法で Google を有効にします。承認済みドメインに `localhost` を追加します。
2. 既存の `.env.local` がなければ `cp -n .env.example .env.local` を実行し、開発用ウェブアプリの設定を `NEXT_PUBLIC_FIREBASE_*` に記入します。OAuth クライアントの秘密鍵やサービスアカウントは使いません。
3. 保存を試すときは開発用 Firestore で `users/{uid}/entries/{date}_{id}` を本人だけが読み書きできることを確認してください。旧メールアドレス形式の記録は移行しません。[データ構造・権限・同期の仕様](docs/firestore.md)を参照してください。
4. サーバーを再起動し、空の状態と入力後の両方で Google ログインを試します。当日の入力がある場合だけ確認が出ます。キャンセルすると入力が残り、成功するとゲストの入力を破棄してホームに戻ります。マイページからログアウトし、別のアカウントで前の記録が表示されないことを確認します。

`pnpm test` では Firebase SDK をモックして認証・切替・同期の待機を検証します。実際のログインや本番データは不要です。

## Firestore のローカル検証

Java 25 と Node.js 24 を使います。`java -version` を確認し、`pnpm test:firestore` を実行してください。初回は npx で Firebase CLI 16.0.1 とエミュレーターを取得します。テストは `demo-calplog` の `127.0.0.1:8080` に限定し、完了後に停止します。Firebase ログインや `.env.local` は不要です。CI でも同じテストを実行します。

## 独立して実行できる検査

| コマンド            | 内容                                                |
| ------------------- | --------------------------------------------------- |
| `pnpm format`       | Prettier でコード・ドキュメントを整形               |
| `pnpm format:check` | 書き換えずに整形漏れを検査                          |
| `pnpm lint`         | ESLint CLI で警告も含めて検査                       |
| `pnpm typecheck`    | ルート型を生成し、TypeScript の strict モードで検査 |
| `pnpm build`        | 本番ビルド                                          |
| `pnpm start`        | ビルド済みのアプリを起動                            |

## 共通UIの確認

`pnpm storybook` を実行して [Storybook](http://localhost:6006) を開きます。CalPlog / Core から端末設定と操作、テーマ比較、入力状態、ゲストの空状態、履歴の行を確認できます。各例は固定データを使い、追加・削除の操作はアカウントや記録に影響しません。

- [共通UI](src/components/ui/) は `Surface` 内で使用します。通常は端末の配色に追従します。比較用には `theme` に `light` または `dark` を指定します。
- Figma 一括配置用 SVG の 01・02・03 を数値と食事行、07・65 を検索と履歴、10・14 を直接入力の参照にしています。入力の枠線と選択中の下線は視認性のために強調しています。
- 「食事を追加」を開き、矢印キーでタブを移動し、Escape で閉じてボタンにフォーカスが戻ることを確認します。スクリーンリーダーではダイアログの名前、入力単位、エラー、星の選択状態も確認します。
- `pnpm build-storybook` の後に `pnpm test:ui` を実行します。ビルド済みの Storybook をポート6206で一時起動し、320px幅と1280px幅で Playwright と axe-core の検査を行います。

## テストの実行

`pnpm test` で Vitest と React Testing Library を実行します。白米150g、卵1個、自由入力120 kcal・8.5 gを合算した結果（425 kcal・18.4 g）や、入力欄の編集・追加・削除を確認します。

ブラウザテストには開発用の接続情報も不要です。環境変数ファイルを置かないクリーンな作業ディレクトリで、以下の順に実行してください。Playwright はテストごとに新しいブラウザ環境を作り、新規ブラウザのゲストとして外部通信を遮断します。

```sh
pnpm exec playwright install --only-shell chromium
pnpm build
pnpm test:e2e
pnpm vrt
```

`pnpm test:e2e` はスマホ幅とPC幅でホームを開き、Tab と Enter を使った自由入力と計算を確認します。入力前と計算後に axe-core で WCAG 2.0・2.1 の A・AA に対応する自動検査を実行します。機能追加時は計算や操作の変更に対応する回帰テストも追加してください。

### 画像回帰テスト（VRT）

現行のゲストホーム、自由入力の計算結果、ログイン画面を Chromium で比較します。スマホ幅（390 × 844）とPC幅（1440 × 900）でライト・ダークを切り替え、計12枚を確認します。食材検索・分量選択・直接入力のライト表示も両サイズで確認し、合計18枚を比較します。ゲストセッションは固定し、GoogleやFirebaseのアカウントは使いません。

`pnpm vrt` は本番ビルド済みのアプリを 127.0.0.1 のポート3199で起動して終了時に停止します。アプリを変更したら再度ビルドしてください。差分が出たら `test-results/` の実際の画像と差分画像を確認します。基準画像がない場合も検査は失敗します。

意図した変更のときだけ `pnpm vrt:update` を実行し、[基準画像](tests/visual/__screenshots__/) を目視で確認してから `pnpm vrt` を再実行します。画像の差分を実装と一緒にレビューしてください。OSやフォントで描画が変わるため、基準更新は macOS（Apple Silicon）と指定の Playwright で行います。別OSの差分をそのまま採用しないでください。

## ブランチ運用とリリース

リニューアル中の変更は `develop` に集約します。`main` は本番公開用です。

1. 最新の `develop` から Issue ごとに作業ブランチ（例 `feature/10-testing`）を作成します。
2. PR のマージ先に `develop` を指定します。Quality の成功を確認し、レビュー後にマージします。
3. `develop` のプレビュー環境で、各機能を組み合わせて動作確認します。
4. リニューアル完了後に `develop` から `main` へリリース PR を作成し、最終確認後にマージします。

公開前に Vercel の本番ブランチが `main` であることを確認してください。プレビューでログインや保存を試す前に、Firebase の接続先が開発用プロジェクトであることも確認します。

## 依存関係の更新とCI

[Quality](.github/workflows/quality.yml) はすべての PR と `develop`・`main` への push で、整形チェック、lint、型検査、単体・コンポーネントテスト、ビルド、E2E・アクセシビリティ検査、VRTを実行します。Ubuntu の `check` と macOS の画像比較 `visual` は並列に実行します。CIから基準画像は更新しません。

[Dependabot](.github/dependabot.yml) は設定が main に入ると、毎週月曜の午前9時（日本時間）に pnpm の依存関係と GitHub Actions の更新を確認し、更新があれば `develop` 宛てに PR を作成します。初回は GitHub の Dependabot 更新ログで両方の実行結果を確認してください。pnpm は設定上 `npm` と指定します。マイナー・パッチ更新をまとめ、メジャー更新は個別に確認します。PR は自動マージしません。

- 追加は `pnpm add <パッケージ名>`、開発用は `pnpm add -D <パッケージ名>` を使います。手動で package.json を変更した後は `pnpm install` を実行します。
- package.json と pnpm-lock.yaml を一緒にレビューします。ロックファイルは pnpm-lock.yaml だけを管理します。
- 依存パッケージのインストールスクリプトの実行可否は pnpm-workspace.yaml で管理します。新しいスクリプトが検出されたら、用途と必要性を確認して個別に設定してください。
- CI は .nvmrc と packageManager の指定に合わせ、`pnpm install --frozen-lockfile` で依存関係の食い違いを検出します。
- Vercel の初回デプロイ前に、既存の Install Command に npm の指定が残っていないか確認します。指定版を使うには [Vercel の Corepack 設定](https://vercel.com/docs/package-managers) を確認し、ビルドログで利用バージョンを照合してください。

Next.js の更新時は[移行ガイド](https://nextjs.org/docs/app/guides/upgrading/version-16)も参照してください。

## 実装の配置方針

Next.js App Router を継続します。`@/*` は `src/*` を参照します。新しい機能から以下の構成に移行します。

- `src/app` にルーティング、レイアウト、Route Handlers を置きます。
- `src/features/<機能名>` に食事・記録・目標などのUI、フック、計算処理とテストをまとめます。
- `src/components` は機能をまたいで使う共通UI、`src/lib` は Firebase 接続などの共有処理に使います。

ホームは React 標準機能と専用フックで明細を管理します。ゲストの明細は端末の現地日付とともに localStorage に保存し、午前0時・起動・復帰時に日付を確認します。ゲストの入力はクラウドに送信しません。ログイン後は Firestore に明細ごとに保存します。今後の採用技術と選定理由は[技術選定メモ](docs/tech-stack.md)にまとめています。
