import { expect, test, type Page, type Route } from "@playwright/test";

const API_URL = "https://api.openai.com/v1/chat/completions";

/** API に送られたリクエストの本文 */
type RequestBody = { model: string; messages: { role: string; content: string }[] };

/** 読み上げられた文を記録するためにページへ足すプロパティ */
type SpokenWindow = Window & { spoken: string[] };

/**
 * 読み上げを差し替え、読み上げた文を window.spoken に記録してすぐ終わったことにする。
 * テスト用のブラウザでは読み上げが終わらないことがあるため。
 * @param {Page} page - 対象のページ
 * @returns {Promise<void>}
 */
const stubSpeech = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const w = window as unknown as SpokenWindow;
    w.spoken = [];
    window.speechSynthesis.speak = (utterance: SpeechSynthesisUtterance) => {
      w.spoken.push(utterance.text);
      setTimeout(() => utterance.onend?.(new SpeechSynthesisEvent("end", { utterance })));
    };
  });
};

/**
 * 読み上げられた文の一覧を取得する。
 * @param {Page} page - 対象のページ
 * @returns {Promise<string[]>} 読み上げられた文
 */
const spokenTexts = (page: Page): Promise<string[]> => page.evaluate(() => (window as unknown as SpokenWindow).spoken);

/**
 * CORS のヘッダーを付けて応答する。
 * @param {Route} route - 横取りしたリクエスト
 * @param {number} status - HTTP ステータス
 * @param {unknown} body - 応答の本文 (JSON にする)
 * @returns {Promise<void>}
 */
const fulfill = (route: Route, status: number, body?: unknown): Promise<void> => route.fulfill({
  status,
  headers: {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "authorization, content-type",
    "content-type": "application/json",
  },
  body: body === undefined ? "" : JSON.stringify(body),
});

/**
 * OpenAI API への通信を横取りし、渡した関数の結果を返答にする。
 * @param {Page} page - 対象のページ
 * @param {(body: RequestBody) => Promise<[number, unknown]> | [number, unknown]} respond - ステータスと本文を返す関数
 * @returns {Promise<RequestBody[]>} 送られたリクエストの本文 (呼ばれるたびに増える)
 */
const mockApi = async (
  page: Page,
  respond: (body: RequestBody) => Promise<[number, unknown]> | [number, unknown],
): Promise<RequestBody[]> => {
  const requests: RequestBody[] = [];
  await page.route(API_URL, async (route) => {
    if (route.request().method() === "OPTIONS") return fulfill(route, 204);

    const body: RequestBody = route.request().postDataJSON();
    requests.push(body);
    const [status, response] = await respond(body);
    await fulfill(route, status, response);
  });
  return requests;
};

/**
 * Chat Completions API の正常な応答を作る。
 * @param {string} content - アシスタントの返答
 * @returns {[number, unknown]} ステータスと本文
 */
const answer = (content: string): [number, unknown] => [200, { choices: [{ message: { content } }] }];

test.beforeEach(async ({ page }) => {
  await stubSpeech(page);
});

test("API キーを入れて送ると、挨拶の返答を読み上げてユーザー入力欄が出る", async ({ page }) => {
  const requests = await mockApi(page, () => answer("はじめまして！"));
  await page.goto("./");

  await expect(page.locator("#api-key")).toBeFocused();
  await expect(page.locator("#user-input-container")).toBeHidden();

  await page.locator("#api-key").fill("sk-test");
  await page.locator("#submit").click();

  await expect(page.locator("#user-input")).toBeVisible();
  await expect(page.locator("#user-input")).toBeFocused();
  expect(await spokenTexts(page)).toEqual(["はじめまして！"]);
  expect(requests).toEqual([{ model: "gpt-5.6-terra", messages: [{ role: "user", content: "こんにちは。" }] }]);
});

test("Enter キーで送ると、履歴ごと API に送って返答を読み上げ、入力欄を空にする", async ({ page }) => {
  const replies = ["はじめまして！", "元気です。"];
  const requests = await mockApi(page, () => answer(replies.shift() ?? ""));
  await page.goto("./");

  await page.locator("#api-key").fill("sk-test");
  await page.locator("#api-key").press("Enter");
  await expect(page.locator("#user-input")).toBeVisible();

  await page.locator("#user-input").fill("元気？");
  await page.locator("#user-input").press("Enter");

  await expect(page.locator("#user-input")).toHaveValue("");
  expect(await spokenTexts(page)).toEqual(["はじめまして！", "元気です。"]);
  expect(requests[1].messages).toEqual([{
    role: "user", content: "こんにちは。",
  }, {
    role: "assistant", content: "はじめまして！",
  }, {
    role: "user", content: "元気？",
  }]);
});

test("処理中は Submit ボタンを押せない", async ({ page }) => {
  let release = () => {};
  const waiting = new Promise<void>((resolve) => { release = resolve; });
  await mockApi(page, async () => {
    await waiting;
    return answer("はじめまして！");
  });
  await page.goto("./");

  await page.locator("#api-key").fill("sk-test");
  await page.locator("#submit").click();

  await expect(page.locator("#submit")).toBeDisabled();
  await expect(page.locator("#submit")).toHaveText("処理中...");

  release();
  await expect(page.locator("#submit")).toBeEnabled();
  await expect(page.locator("#submit")).toHaveText("Submit");
});

test("API キーを Cookie に保存し、読み直すと入力済みで Submit ボタンにフォーカスがある", async ({ page }) => {
  await mockApi(page, () => answer("はじめまして！"));
  await page.goto("./");

  await page.locator("#api-key").fill("sk-test");
  await page.locator("#submit").click();
  await expect(page.locator("#user-input")).toBeVisible();

  await page.reload();

  await expect(page.locator("#api-key")).toHaveValue("sk-test");
  await expect(page.locator("#submit")).toBeFocused();
});

test("API がエラーを返したら、エラーを表示して入力を残し、もう一度送れる", async ({ page }) => {
  const responses: [number, unknown][] = [
    answer("はじめまして！"),
    [401, { error: { message: "Incorrect API key provided" } }],
    answer("元気です。"),
  ];
  const requests = await mockApi(page, () => responses.shift() ?? answer(""));
  await page.goto("./");

  await page.locator("#api-key").fill("sk-test");
  await page.locator("#submit").click();
  await expect(page.locator("#user-input")).toBeVisible();

  await page.locator("#user-input").fill("元気？");
  await page.locator("#submit").click();

  await expect(page.locator("#error")).toHaveText("OpenAI API error: Incorrect API key provided");
  await expect(page.locator("#submit")).toBeEnabled();
  await expect(page.locator("#submit")).toHaveText("Submit");
  await expect(page.locator("#user-input")).toHaveValue("元気？");

  await page.locator("#submit").click();

  await expect(page.locator("#error")).toBeHidden();
  await expect(page.locator("#user-input")).toHaveValue("");
  expect(await spokenTexts(page)).toEqual(["はじめまして！", "元気です。"]);
  // 失敗したメッセージは履歴に残らず、やり直しで 1 回だけ送られる
  expect(requests[2].messages.filter((m) => m.content === "元気？")).toHaveLength(1);
});
