import { afterEach, describe, expect, it, vi } from "vitest";
import getResponse, { type ChatMessage } from "./get_response";

const messages: ChatMessage[] = [{
  role: "user", content: "こんにちは。",
}];

/**
 * fetch を、指定した本文とステータスを返すモックに差し替える。
 * @param {unknown} body - 応答の本文。文字列ならそのまま、それ以外は JSON にして返す
 * @param {number} status - HTTP ステータス
 * @returns {ReturnType<typeof vi.fn>} 差し替えた fetch のモック
 */
const stubFetch = (body: unknown, status = 200) => {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  const fetchMock = vi.fn(async () => new Response(text, { status, statusText: status === 200 ? "OK" : "Error" }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getResponse", () => {
  it("Chat Completions API にモデル、メッセージ、API キーを付けて POST する", async () => {
    const fetchMock = stubFetch({ choices: [{ message: { content: "やあ" } }] });

    await getResponse(messages, "sk-test");

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ Authorization: "Bearer sk-test", "Content-Type": "application/json" });
    expect(JSON.parse(init.body as string)).toEqual({ model: "gpt-5.6-terra", messages });
  });

  it("最初の選択肢の本文を返す", async () => {
    stubFetch({ choices: [{ message: { content: "こんにちは！" } }] });
    await expect(getResponse(messages, "sk-test")).resolves.toBe("こんにちは！");
  });

  it("本文が null なら空文字列を返す", async () => {
    stubFetch({ choices: [{ message: { content: null } }] });
    await expect(getResponse(messages, "sk-test")).resolves.toBe("");
  });

  it("エラー応答のときは API のエラーメッセージ付きで例外を投げる", async () => {
    stubFetch({ error: { message: "Incorrect API key provided" } }, 401);
    await expect(getResponse(messages, "bad")).rejects.toThrow("OpenAI API error: Incorrect API key provided");
  });

  it("エラー応答の本文が JSON でなければステータスを使う", async () => {
    stubFetch("Bad Gateway", 502);
    await expect(getResponse(messages, "sk-test")).rejects.toThrow("OpenAI API error: 502 Error");
  });
});
