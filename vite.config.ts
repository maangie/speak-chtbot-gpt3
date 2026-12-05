import { defineConfig } from "vitest/config";

/**
 * Vite (ビルドと開発サーバー) と Vitest (テスト) の設定。
 * ビルド結果は dist/ に出力し、GitHub Pages の /speak-chtbot-gpt3/dist/ で配信する。
 */
export default defineConfig({
  // 配信先のパスに依存しないよう、アセットを相対パスで参照する
  base: "./",

  build: {
    outDir: "dist",
  },

  server: {
    // 開発サーバー起動時にブラウザを開く
    open: true,
  },

  test: {
    include: ["src/**/*.test.ts"],
  },
});
