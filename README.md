# speak-chatbot-gpt3

[![CI](https://github.com/maangie/speak-chtbot-gpt3/actions/workflows/ci.yml/badge.svg)](https://github.com/maangie/speak-chtbot-gpt3/actions/workflows/ci.yml)

OpenAI の Chat Completions API と日本語で会話し、返答を音声で読み上げるブラウザ用チャットボット。

公開ページ: https://maangie.github.io/speak-chtbot-gpt3/dist/

## 使い方

1. [OpenAI の API キー](https://platform.openai.com/api-keys)を用意する
2. ページを開いて API キーを入力し、「Submit」を押す（Enter キーでもよい）
3. ボットの挨拶が読み上げられたら、「User Input」に話しかける文を入れて送る

- 返答は画面には出ず、音声だけで返ってくる
- API キーはブラウザの Cookie に保存され、次に開いたときは入力済みになる
- API キーはブラウザから OpenAI に直接送られ、ほかのサーバーは通らない

## 必要なもの

- [Node.js](https://nodejs.org/ja/) 22.12 以上（CI では 26 を使っている）
- [npm](https://www.npmjs.com/)

## 準備

```shell
npm install
npx playwright install chromium  # E2E テスト用のブラウザ。E2E テストを動かすときだけ必要
```

## 開発

```shell
npm run dev  # 開発サーバーを起動し、ブラウザで開く
```

## テスト

```shell
npm test            # 単体テスト (Vitest) を 1 回実行
npm run test:watch  # 単体テストを、変更を監視して実行
npm run test:e2e    # E2E テスト (Playwright)。ビルドした dist/ をブラウザで操作する
npm run typecheck   # 型チェック
```

E2E テストでは、OpenAI API への通信と音声の読み上げを差し替えるので、API キーは要らない。

## ビルド

```shell
npm run build    # dist/ に出力する
npm run preview  # dist/ をローカルで確認する
```

GitHub Pages は `main` ブランチのルートを配信しているので、ソースを変えたら `npm run build` を実行し、`dist/` もコミットする。

## CI

GitHub Actions（`.github/workflows/ci.yml`）で、`main` への push と pull request のたびに次を実行する。

1. 型チェック
2. 単体テスト
3. ビルドし、コミットされた `dist/` がビルド結果と一致しているか確かめる
4. E2E テスト

## ディレクトリ構成

| パス | 内容 |
|---|---|
| `index.html` | ページの HTML |
| `src/` | TypeScript のソースと単体テスト（`*.test.ts`） |
| `public/` | そのまま配信する CSS とアイコン |
| `e2e/` | E2E テスト |
| `dist/` | ビルド結果（GitHub Pages で配信する） |
