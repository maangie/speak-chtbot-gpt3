import ChatManager from "./chat_manager";
import speak from "./speak";
import { setCookie, getCookie } from "./cookie";

(() => {
  /**
   * IDを使ってHTMLElementを取得するヘルパー関数
   * @param {string} name - HTMLElementのID
   * @return {HTMLElement} 指定されたIDのHTMLElement
   */
  const $ = (name: string): HTMLElement => <HTMLElement>document.getElementById(name);

  /**
   * apiKeyの値に基づいて、submitボタンまたはapiKey入力にフォーカスを設定
   * (最初の送信までuserInput入力は隠れていてフォーカスできないため、submitボタンにする)
   * @param {HTMLInputElement} apiKey - apiKeyの入力要素
   */
  const setUpFocus = (apiKey: HTMLInputElement) => {
    if (apiKey.value.length) $("submit").focus();
    else apiKey.focus();
  };

  /**
   * エラーメッセージを表示する。null なら表示を消す
   * @param {string | null} message - 表示するエラーメッセージ
   */
  const showError = (message: string | null) => {
    const error = $("error");
    error.innerText = message ?? "";
    error.hidden = message === null;
  };

  /**
   * Enterキーでメッセージを送信できるようにする
   * @param {HTMLInputElement} input - 入力要素
   * @param {HTMLButtonElement} submitButton - 送信ボタン要素
   */
  const handleEnterKey = (input: HTMLInputElement, submitButton: HTMLButtonElement) => {
    input.onkeydown = (event: KeyboardEvent) => {
      if (event.keyCode === 13) {
        event.preventDefault();
        submitButton.click();
      }
    };
  };

  /**
   * submitボタンのクリックイベントを処理
   * @async
   * @param {ChatManager} chatManager - ChatManagerインスタンス
   * @param {HTMLInputElement} apiKey - apiKeyの入力要素
   * @param {HTMLInputElement} userInput - ユーザー入力要素
   * @param {HTMLButtonElement} submitButton - 送信ボタン要素
   */
  const handleSubmit = async (
    chatManager: ChatManager,
    apiKey: HTMLInputElement,
    userInput: HTMLInputElement,
    submitButton: HTMLButtonElement
  ) => {
    const apiKeyValue = apiKey.value;
    setCookie("apiKey", apiKeyValue);

    // 処理中はsubmitボタンを無効化し、前回のエラー表示を消す
    submitButton.disabled = true;
    submitButton.innerText = "処理中...";
    showError(null);

    try {
      // ユーザーメッセージとアシスタントの回答をチャットに追加
      if (chatManager.hasMessages()) await chatManager.talk(userInput.value, apiKeyValue);
      else await chatManager.initializeMessages(apiKeyValue);

      // アシスタントの最後のメッセージを読み上げ
      await speak(chatManager.getLastMessage());
      // userInputコンテナを表示し、値をクリアしてフォーカスを設定
      $("user-input-container").hidden = false;
      userInput.value = "";
      userInput.focus();
    } catch (error) {
      // 失敗したときは入力を残したままエラーを表示し、もう一度送れるようにする
      showError(error instanceof Error ? error.message : String(error));
    } finally {
      // submitボタンを再度有効化
      submitButton.disabled = false;
      submitButton.innerText = "Submit";
    }
  };

  // HTML要素への参照を取得
  const apiKey = <HTMLInputElement>$("api-key");
  const submitButton = <HTMLButtonElement>$("submit");

  // ChatManagerインスタンスを初期化
  const chatManager = new ChatManager();

  // クッキーからapiKeyをロードし、入力フォーカスを設定
  apiKey.value = getCookie("apiKey");
  setUpFocus(apiKey);

  // 入力要素にEnterキーイベントリスナを追加
  for (const input of document.querySelectorAll<HTMLInputElement>("input[type='text']"))
    handleEnterKey(input, submitButton);

  /**
   * submitボタンのonclickイベントを設定
   */
  submitButton.onclick = () => handleSubmit(chatManager, apiKey, <HTMLInputElement>$("user-input"), submitButton);
})();
