/** OpenAI Chat Completions API のエンドポイント */
const API_URL = "https://api.openai.com/v1/chat/completions";

/** 使用するモデル (gpt-3.5-turbo は 2026-10-23 に提供終了) */
const MODEL = "gpt-5.6-terra";

/** チャットメッセージの送り手 */
export type ChatRole = "system" | "user" | "assistant";

/** Chat Completions API に送るメッセージ */
export type ChatMessage = { role: ChatRole; content: string };

/** Chat Completions API の応答のうち、このアプリで使う部分 */
type ChatCompletionResponse = {
  choices: { message: { content: string | null } }[];
};

/**
 * API のエラー応答から表示用のメッセージを作る。
 * @param {Response} response - fetch の応答
 * @returns {Promise<string>} エラーメッセージ
 */
const errorMessageOf = async (response: Response): Promise<string> => {
  const body = await response.json().catch(() => null);
  return body?.error?.message ?? `${response.status} ${response.statusText}`;
};

/**
 * OpenAI の Chat Completions API からチャットの応答を取得する。
 * @async
 * @param {ChatMessage[]} messages - チャットダイアログのメッセージの配列
 * @param {string} apiKey - OpenAI API の認証キー
 * @returns {Promise<string>} API からの応答の本文
 * @throws {Error} API がエラーを返したとき
 * @example
 * const messages = [
 *   { role: "user", content: "Who won the world series in 2020?" },
 *   { role: "assistant", content: "The Los Angeles Dodgers won the World Series in 2020." },
 *   { role: "user", content: "Who was the MVP?" }
 * ];
 * const apiKey = "your_openai_api_key";
 * console.log(await getResponse(messages, apiKey));
 */
const getResponse = async (messages: ChatMessage[], apiKey: string): Promise<string> => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: MODEL, messages }),
  });
  if (!response.ok) throw new Error(`OpenAI API error: ${await errorMessageOf(response)}`);

  const data: ChatCompletionResponse = await response.json();
  return data.choices[0].message.content ?? "";
};

if (require.main === module) {
  (async () => {
    const messages: ChatMessage[] = [{
      role: "user", content: "Who won the world series in 2020?",
    }, {
      role: "assistant", content: "The Los Angeles Dodgers won the World Series in 2020.",
    }, {
      role: "user", content: "Who was the MVP?",
    }];
    const apiKey = "your_api_key";
    console.log(await getResponse(messages, apiKey));
  })();
}

export default getResponse;
