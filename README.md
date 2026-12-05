# speak-chatbot-gpt3

OpenAI の Chat Completions API と日本語で会話し、返答を音声で読み上げるブラウザ用チャットボット。

## REQUIREMENTS
- [Node.js](https://nodejs.org/ja/)
- [npm](https://www.npmjs.com/)

ビルドには [Vite](https://vite.dev/)、テストには [Vitest](https://vitest.dev/) を使う。どちらも `npm install` で入る。

## SETUP
```shell
npm install
```

## START DEV SERVER
```shell
npm run dev
```

## TEST
```shell
npm test            # 単体テスト (Vitest) を 1 回実行
npm run test:watch  # 単体テストを、変更を監視して実行
npm run test:e2e    # E2E テスト (Playwright)。ビルドした dist/ をブラウザで操作する
npm run typecheck   # 型チェック
```

E2E テストを初めて動かす前に、テスト用のブラウザを入れる。

```shell
npx playwright install chromium
```

E2E テストでは OpenAI API への通信と音声の読み上げを差し替えるので、API キーは要らない。

## BUILD
```shell
npm run build    # dist/ に出力
npm run preview  # dist/ をローカルで確認
```

GitHub Pages は `main` ブランチのルートを配信しているため、ビルドした `dist/` もコミットする。
公開先: https://maangie.github.io/speak-chtbot-gpt3/dist/
