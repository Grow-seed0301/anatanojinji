# 人事診断DX × 人事の健康管理

OEM加盟企業が自社ブランドで顧客へ「人事診断サービス」を提供できるマルチテナントSaaSプラットフォーム。

## 技術スタック

| 層 | 技術 |
|---|---|
| フロントエンド | Next.js 15, TypeScript, Tailwind CSS |
| バックエンド | NestJS (Node.js), TypeScript |
| 認証 | Firebase Auth |
| ORM | Prisma |
| DB | PostgreSQL 16 |
| PDF生成 | pdf-lib |
| メール | Nodemailer |
| 状態管理 | Zustand, TanStack Query |

## ユーザー区分

| 区分 | 権限 |
|---|---|
| システム管理者 | 全OEM・全顧客閲覧管理 |
| OEM加盟企業管理者 | 自社データのみ管理 |
| OEM担当者 | 自身発行URL経由データ管理 |
| 顧客企業 | 診断回答のみ（認証不要） |

## セットアップ

### 1. 前提条件
- Node.js 18+
- Docker & Docker Compose
- Firebase プロジェクト

### 2. 環境変数の設定

```bash
# バックエンド
cp backend/.env.example backend/.env
# .env を編集してFirebase・DB・メール設定を入力

# フロントエンド
cp frontend/.env.local.example frontend/.env.local
# Firebase設定を入力
```

### 3. 起動

```bash
# DBとRedisを起動
npm run db:up

# 依存パッケージインストール
cd backend && npm install
cd ../frontend && npm install

# DBマイグレーション
npm run db:migrate

# 初期データ投入（診断カテゴリ・質問）
npm run db:seed

# 開発サーバー起動（フロント・バック同時）
npm run dev
```

### アクセスURL

| サービス | URL |
|---|---|
| フロントエンド | http://localhost:3000 |
| バックエンドAPI | http://localhost:3001/api/v1 |
| Swagger UI | http://localhost:3001/api/docs |
| 申込フォーム例 | http://localhost:3000/form/{slug} |

## Phase 1 実装済み機能

- ✅ マルチテナント（OEM）データ分離
- ✅ Firebase Auth 認証（役割ベースアクセス制御）
- ✅ OEM企業管理 CRUD
- ✅ フォームURL発行（OEM単位・担当者単位）
- ✅ 顧客向け申込フォーム（公開・認証不要）
- ✅ 診断スコア自動計算
- ✅ 課題・提案の自動生成
- ✅ 診断書手動編集
- ✅ 請求書生成・PDF
- ✅ 入金確認処理
- ✅ 領収書生成
- ✅ メール通知（申込確認・請求書・診断書・領収書）
- ✅ OEM管理ダッシュボード

## Phase 2 予定機能

- [ ] クレジットカード決済（Stripe）
- [ ] AI診断コメント生成（Claude API）
- [ ] 売上分析ダッシュボード
- [ ] LINE通知連携
- [ ] システム管理者画面
- [ ] PWA化

## APIエンドポイント概要

```
POST   /api/v1/applications         - 申込送信（公開）
GET    /api/v1/url-keys/form/:slug  - フォーム情報取得（公開）

GET    /api/v1/applications         - 申込一覧
GET    /api/v1/applications/:id     - 申込詳細

POST   /api/v1/diagnoses/generate/:applicationId  - 診断書生成
PATCH  /api/v1/diagnoses/:id        - 診断書編集

POST   /api/v1/invoices/application/:id  - 請求書生成
PATCH  /api/v1/invoices/:id/payment-confirm  - 入金確認

GET    /api/v1/tenants              - OEM一覧（管理者のみ）
POST   /api/v1/tenants              - OEM登録
PATCH  /api/v1/tenants/:id         - OEM情報更新
```

## DB設計（主要テーブル）

```
tenants           - OEM加盟企業（テナント）
users             - システム/OEM管理者/担当者
url_keys          - 発行URLキー（OEM単位/担当者単位）
applications      - 申込データ（顧客情報+回答）
answers           - 診断回答
diagnosis_categories - 診断カテゴリ（7カテゴリ）
diagnosis_questions  - 診断質問
diagnoses         - 診断書（スコア・課題・提案）
invoices          - 請求書
receipts          - 領収書
price_plans       - OEM料金プラン
```

> **重要設計原則**: 全テーブルに `tenant_id` を保持し、
> クエリレベルでOEM間のデータ分離を徹底する。
