import getResponse, { type ChatMessage } from "./get_response";

/**
 * チャットの管理を行うクラス。
 * OpenAI の Chat Completions API で使用するメッセージの追加、削除、取得などを行います。
 *
 * @example
 *   (async () => {
 *     const chatManager = new ChatManager();
 *     await chatManager.initializeMessages("your_api_key");
 *     console.log(chatManager.getMessages());
 *   })();
 */
class ChatManager {
  messages: ChatMessage[] = [];

  /**
   * ChatManager クラスのインスタンスを生成し、メッセージを初期化します。
   */
  constructor() {
    this.clearMessages();
  }

  /**
   * メッセージをすべてクリアします。
   */
  clearMessages(): void {
    this.messages = [];
  }

  /**
   * メッセージを初期化し、ユーザーのメッセージとアシスタントの回答を追加します。
   * API の呼び出しに失敗したときは、それまでのメッセージを変えずに例外を投げます。
   * @param api_key OpenAI APIのキー
   * @returns Promise<void>
   */
  async initializeMessages(api_key: string): Promise<void> {
    const greeting = "こんにちは。";
    const answer = await getResponse([{ role: "user", content: greeting }], api_key);

    this.clearMessages();
    this.appendUserMessage(greeting);
    this.appendAssistantAnswer(answer);
  }

  /**
   * ユーザーのメッセージを送り、そのメッセージとアシスタントの回答を履歴に追加します。
   * API の呼び出しに失敗したときは、履歴を変えずに例外を投げます。
   * @param message ユーザーのメッセージ
   * @param api_key OpenAI APIのキー
   * @returns Promise<string> アシスタントの回答
   */
  async talk(message: string, api_key: string): Promise<string> {
    const answer = await getResponse([...this.getMessages(), { role: "user", content: message }], api_key);

    this.appendUserMessage(message);
    this.appendAssistantAnswer(answer);
    return answer;
  }

  /**
   * メッセージがあるかどうかを確認します。
   * @returns boolean メッセージがある場合は true、ない場合は false
   */
  hasMessages(): boolean {
    return !!this.messages.length;
  }

  /**
   * メッセージの長さを管理し、必要に応じて古いメッセージを削除します。
   */
  manageMessages(): void {
    while (this.getConversation().join("").length >= 4000) {
      this.messages.splice(0, 3);
    }
  }

  /**
   * アシスタントの回答をメッセージに追加します。
   * @param answer アシスタントの回答
   */
  appendAssistantAnswer(answer: string): void {
    this.messages.push({ role: "assistant", content: answer });
    this.manageMessages();
  }

  /**
   * ユーザーのメッセージを追加します。
   * @param message ユーザーのメッセージ
   */
  appendUserMessage(message: string): void {
    this.messages.push({ role: "user", content: message });
    this.manageMessages();
  }

  /**
   * 会話の内容を取得します。
   * @returns Array<string> 会話の内容を格納した配列
   */
  getConversation(): Array<string> {
    return this.messages
      .slice(1)
      .reverse()
      .map((message) => message.content);
  }

  /**
   * メッセージを取得します。
   * @returns ChatMessage[] メッセージの配列
   */
  getMessages(): ChatMessage[] {
    return this.messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));
  }

  /**
   * 最後のメッセージを取得します。
   * @returns string 最後のメッセージの内容
   */
  getLastMessage(): string {
    return this.messages[this.messages.length - 1].content;
  }
}

export default ChatManager;
