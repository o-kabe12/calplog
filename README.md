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

[ホーム](http://localhost:3000) を開き、自由入力で食材名・カロリー・タンパク質を入力して「出力」を押します。ゲストの計算とビルドは Firebase の接続設定なしで確認できます。ログインとクラウド保存を試す場合は以下を設定してください。

## Googleログインと開発用Firebase

現行版は NextAuth.js でGoogle認証した後、サーバーでカスタムトークンを発行します。[認証の移行](https://github.com/o-kabe12/calplog/issues/12)まで次の設定が必要です。

1. 開発専用の Firebase プロジェクトでウェブアプリを登録し、Authentication と Cloud Firestore を準備します。開発用アカウントを使い、現行の保存先 `users/{email}/records/{date}` を本人だけが読み書きできるようにします。
2. 既存の `.env.local` がない場合のみ `cp -n .env.example .env.local` でテンプレートをコピーします。ウェブアプリの設定を対応する `NEXT_PUBLIC_FIREBASE_*` に記入します。
3. 開発用Google OAuthクライアントに `http://localhost:3000/api/auth/callback/google` を登録し、`GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET` を設定します。`NEXTAUTH_URL` は `http://localhost:3000`、`NEXTAUTH_SECRET` は `openssl rand -base64 32` で生成した開発専用の値を使います。
4. 同じ開発用プロジェクトのサービスアカウントから project_id、client_email、private_key を対応する `FIREBASE_ADMIN_SDK_*` に設定します。秘密鍵の改行は `\n` 形式にも対応します。サービスアカウントのファイルはリポジトリ外に保管し、秘密情報を `NEXT_PUBLIC_*` や `.env.example` に入れないでください。
5. 開発サーバーを再起動し、ログイン、計算結果の保存、マイページでの再表示を開発用データで確認します。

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

`pnpm test` で Vitest と React Testing Library を実行します。白米150g、卵1個、自由入力120 kcal・8.5 gを合算した結果（448 kcal・18.4 g）や、入力欄の編集・追加・削除を確認します。

ブラウザテストには開発用の接続情報も不要です。環境変数ファイルを置かないクリーンな作業ディレクトリで、以下の順に実行してください。Playwright はテストごとに新しいブラウザ環境を作り、セッションをゲストに固定して外部通信を遮断します。

```sh
pnpm exec playwright install --only-shell chromium
pnpm build
pnpm test:e2e
pnpm vrt
```

`pnpm test:e2e` はスマホ幅とPC幅でホームを開き、Tab と Enter を使った自由入力と計算を確認します。入力前と計算後に axe-core で WCAG 2.0・2.1 の A・AA に対応する自動検査を実行します。機能追加時は計算や操作の変更に対応する回帰テストも追加してください。

### 画像回帰テスト（VRT）

現行のゲストホーム、自由入力の計算結果、ログイン画面を Chromium で比較します。スマホ幅（390 × 844）とPC幅（1440 × 900）でライト・ダークを切り替え、計12枚を確認します。ゲストセッションは固定し、GoogleやFirebaseのアカウントは使いません。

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

既存の NextAuth.js・SWR・Zustand は機能別の移行まで使用します。今後の採用技術と選定理由は[技術選定メモ](docs/tech-stack.md)にまとめています。
