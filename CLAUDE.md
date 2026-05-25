# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

OEM加盟企業が自社ブランドで顧客へ「人事診断サービス」を提供できるマルチテナントSaaSプラットフォーム。顧客企業（認証不要）が申込フォームに回答 → OEM担当者が診断書を生成・編集 → 請求書・領収書発行という業務フローを支える。

## コマンド

### ルート（フロント・バック同時操作）

```bash
npm run dev          # フロント・バック同時起動
npm run db:up        # PostgreSQL + Redis をDockerで起動
npm run db:down      # Docker停止
npm run db:migrate   # Prismaマイグレーション実行
npm run db:seed      # 診断カテゴリ・質問の初期データ投入
npm run setup        # 初回セットアップ（db:up + install + prisma generate）
```

### バックエンド（`cd backend`）

```bash
npm run start:dev    # ウォッチモードで起動（port 3001）
npm run build        # プロダクションビルド
npm run lint         # ESLint（--fix付き）
npm test             # Jest ユニットテスト
npm run test:e2e     # E2Eテスト
npm run test:cov     # カバレッジレポート付きテスト
npm run seed         # シードデータ投入
```

単一テストの実行：
```bash
cd backend && npx jest src/applications/applications.service.spec.ts
```

### フロントエンド（`cd frontend`）

```bash
npm run dev          # 開発サーバー起動（port 3000）
npm run build        # プロダクションビルド
npm run lint         # ESLint
```

## アーキテクチャ

### システム構成

```
frontend/   Next.js 16 (App Router) — port 3000
backend/    NestJS — port 3001 (/api/v1)
DB          PostgreSQL 16（Docker）— port 5432
Cache       Redis 7（Docker）— port 6379
```

### マルチテナント設計（最重要原則）

**全テーブルに`tenant_id`を保持し、クエリレベルでOEM間のデータを分離する。**
サービスクラスの各メソッドで`checkTenantAccess(tenantId, requestUser)`を必ず呼ぶ。
`SYSTEM_ADMIN`ロールのみ全テナントデータにアクセス可能。

### 認証フロー

1. フロントエンド：Firebase Auth でログイン → IDトークン取得
2. `frontend/lib/api.ts`のaxiosインターセプターが`Authorization: Bearer <token>`を自動付与
3. バックエンド：`FirebaseAuthGuard`がFirebase Admin SDKでトークン検証 → PrismaでDBユーザー照合 → `request.user`にセット
4. 公開エンドポイント（申込フォーム等）は`@Public()`デコレータで認証をスキップ

### ユーザーロール

| ロール | 権限範囲 |
|---|---|
| `SYSTEM_ADMIN` | 全テナントデータ閲覧・管理 |
| `OEM_ADMIN` | 自テナントのデータのみ管理 |
| `OEM_STAFF` | 自身が担当する申込データのみ |

ロール制限はコントローラーで`@Roles(UserRole.OEM_ADMIN)`＋`RolesGuard`で付与。

### バックエンドモジュール構成

NestJSの標準モジュール分割。`AppModule`で`FirebaseAuthGuard`をグローバルガードとして登録。

- `applications` — 申込受付（`@Public()`の公開エンドポイントあり）
- `diagnoses` — 診断書生成・スコア計算・手動編集
- `invoices` — 請求書生成・入金確認
- `receipts` — 領収書発行
- `tenants` — OEM企業管理（`SYSTEM_ADMIN`のみ）
- `url-keys` — 申込フォームURL発行
- `users` — ユーザー管理
- `pdf` — pdf-libによるPDF生成（共有サービス）
- `mail` — Nodemailerによるメール送信（共有サービス）
- `prisma` — DBクライアント（グローバルモジュール）

### フロントエンドルーティング（App Router）

```
app/(oem)/          # OEM管理画面（Firebase認証必須）
  dashboard/        # ダッシュボード
  applications/     # 申込一覧
  diagnoses/        # 診断書一覧
  invoices/         # 請求書一覧
  customers/        # 顧客一覧
  staff/            # 担当者管理
  url-keys/         # URLキー管理
  settings/         # 設定

app/form/[slug]/    # 顧客向け申込フォーム（認証不要・公開）
app/login/          # ログイン・パスワードリセット
```

### フロントエンド状態管理

- **Zustand**（`store/auth.ts`）：`firebaseUser`（FirebaseUser）と`appUser`（DBユーザー）の2層で管理
- **TanStack Query**：サーバーデータのフェッチ・キャッシュ
- **React Hook Form + Zod**：フォームバリデーション

### 診断スコア計算ロジック

`DiagnosesService.calculateScores()`：回答の`scaleValue`（1〜5段階）をカテゴリ別に集計し百分率に換算。
スコア50未満→高リスク課題、50〜70未満→中リスク課題として`generateIssues()`・`generateProposals()`で自動生成。

## 環境変数

```bash
# backend/.env（backend/.env.exampleを参照）
DATABASE_URL=postgresql://postgres:password@localhost:5432/hr_diagnosis_dx
FIREBASE_PROJECT_ID=
FIREBASE_PRIVATE_KEY=
FIREBASE_CLIENT_EMAIL=

# frontend/.env.local（frontend/.env.local.exampleを参照）
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_FIREBASE_*=  # Firebaseクライアント設定
```

## 注意事項

- **Next.js バージョン**：16.2.6はトレーニングデータと異なるAPIや慣習を持つ可能性がある。コードを書く前に`node_modules/next/dist/docs/`の該当ガイドを確認すること（`frontend/AGENTS.md`参照）。
- **Prismaスキーマ変更後**：`npx prisma generate`でクライアント再生成が必要。
- **シードデータ**：診断カテゴリ（7カテゴリ）と質問は`npm run db:seed`で投入。アプリが正常動作するために必須。
