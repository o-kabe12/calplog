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

## ブランチ運用とリリース

リニューアル中の変更は `develop` に集約します。`main` は本番公開用です。

1. 最新の `develop` から Issue ごとに作業ブランチ（例 `feature/10-testing`）を作成します。
2. PR のマージ先に `develop` を指定します。Quality の成功を確認し、レビュー後にマージします。
3. `develop` のプレビュー環境で、各機能を組み合わせて動作確認します。
4. リニューアル完了後に `develop` から `main` へリリース PR を作成し、最終確認後にマージします。

公開前に Vercel の本番ブランチが `main` であることを確認してください。プレビューでログインや保存を試す前に、Firebase の接続先が開発用プロジェクトであることも確認します。

## 依存関係の更新とCI

[Quality](.github/workflows/quality.yml) はすべての PR と `develop`・`main` への push で、整形チェック、lint、型検査、本番ビルドを実行します。画像回帰テストとDependabotの導入は [#10](https://github.com/o-kabe12/calplog/issues/10) で進めます。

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
