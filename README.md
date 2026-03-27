# 作業報告書管理システム (Work Report Management System)

このシステムは、現場での作業内容（調整、部品交換、点検等）を記録し、管理するためのWebアプリケーションです。

## 1. システム構成
- **フロントエンド**: React (Vite) + Tailwind CSS (Cloudflare Pagesにデプロイ)
- **バックエンド**: Node.js (Express) + SQLite (GCP VPS上で動作)
- **通信**: Cloudflare Tunnel (`cloudflared`) を使用し、VPSを外部に安全に公開します。

---

## 2. 開発・ローカル実行手順

### バックエンドの起動
```bash
cd backend
npm install
npm run dev
```
※ ポート 3001 で起動します。

### フロントエンドの起動
```bash
cd frontend
npm install
npm run dev
```

---

## 3. VPS (GCP Always Free) へのデプロイ手順

### ステップ1: GCP VPSの準備
1. GCPコンソールから `e2-micro` インスタンス（OS: Ubuntu）を作成します。
2. SSHでログインし、Node.jsをインストールします。
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

### ステップ2: バックエンドの配置と起動
1. リポジトリをクローンし、ビルドします。
   ```bash
   git clone <URL>
   cd test/backend
   npm install
   npm run build
   ```
2. `pm2` 等で永続化して起動します。
   ```bash
   sudo npm install -g pm2
   pm2 start dist/server.js --name "work-report-api"
   ```

### ステップ3: Cloudflare Tunnel の設定方法
ドメインを購入せずに、Cloudflareの無料プロキシ機能を使って公開します。
1. Cloudflare Dashboard の [Zero Trust] > [Networks] > [Tunnels] から新規Tunnelを作成します。
2. VPS側で表示されるインストールコマンドを実行します。
3. [Public Hostname] 設定で以下を入力します：
   - **Subdomain**: 適当な名前 (例: `api-report`)
   - **Domain**: Cloudflareで管理しているドメイン（または無料のサブドメイン提供サービスを利用）
   - **Service Type**: `HTTP`
   - **URL**: `localhost:3001`
4. これで、`https://api-report.yourdomain.com/api/reports` のようにアクセス可能になります。

---

## 4. フロントエンド (Cloudflare Pages) のデプロイ手順

1. Cloudflare Dashboard の [Workers & Pages] から [Create application] > [Pages] > [Connect to Git] を選択。
2. リポジトリ `gzxq1590/test` を連携。
3. ビルド設定：
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Root directory**: `frontend`
4. **環境変数の設定**:
   - `VITE_API_URL`: 上記Cloudflare Tunnelで設定した公開URLを指定します。
5. [Save and Deploy] をクリックして完了です。

---

## 5. 初学者向け：コードのポイント
- **フォームバリデーション**: `react-hook-form` と `zod` を使用し、入力漏れを防いでいます。
- **データベース**: `sqlite3` を使用しており、サーバー起動時に自動的にテーブルが作成されるため、複雑なDB構築作業は不要です。
- **デザイン**: `Tailwind CSS` により、モバイルでも使いやすいモダンなレイアウトにしています。
