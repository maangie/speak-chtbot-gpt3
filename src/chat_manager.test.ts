import { beforeEach, describe, expect, it, vi } from "vitest";
import ChatManager from "./chat_manager";
import getResponse from "./get_response";

vi.mock("./get_response", () => ({ default: vi.fn() }));

const getResponseMock = vi.mocked(getResponse);

beforeEach(() => {
  getResponseMock.mockReset();
});

describe("ChatManager", () => {
  it("作った直後はメッセージがない", () => {
    expect(new ChatManager().hasMessages()).toBe(false);
  });

  it("ユーザーとアシスタントのメッセージを順に追加する", () => {
    const chatManager = new ChatManager();
    chatManager.appendUserMessage("こんにちは");
    chatManager.appendAssistantAnswer("こんにちは！");

    expect(chatManager.hasMessages()).toBe(true);
    expect(chatManager.getMessages()).toEqual([{
      role: "user", content: "こんにちは",
    }, {
      role: "assistant", content: "こんにちは！",
    }]);
    expect(chatManager.getLastMessage()).toBe("こんにちは！");
  });

  it("getMessages はコピーを返し、書き換えても中身は変わらない", () => {
    const chatManager = new ChatManager();
    chatManager.appendUserMessage("元の文");

    chatManager.getMessages()[0].content = "書き換え";

    expect(chatManager.getLastMessage()).toBe("元の文");
  });

  it("clearMessages ですべて消える", () => {
    const chatManager = new ChatManager();
    chatManager.appendUserMessage("こんにちは");
    chatManager.clearMessages();

    expect(chatManager.hasMessages()).toBe(false);
  });

  it("getConversation は最初のメッセージを除き、新しい順に本文を返す", () => {
    const chatManager = new ChatManager();
    chatManager.appendUserMessage("1");
    chatManager.appendAssistantAnswer("2");
    chatManager.appendUserMessage("3");

    expect(chatManager.getConversation()).toEqual(["3", "2"]);
  });

  it("initializeMessages は履歴を消し、挨拶を送って返答を追加する", async () => {
    getResponseMock.mockResolvedValue("はじめまして");
    const chatManager = new ChatManager();
    chatManager.appendUserMessage("古いメッセージ");

    await chatManager.initializeMessages("sk-test");

    expect(getResponseMock).toHaveBeenCalledWith([{ role: "user", content: "こんにちは。" }], "sk-test");
    expect(chatManager.getMessages()).toEqual([{
      role: "user", content: "こんにちは。",
    }, {
      role: "assistant", content: "はじめまして",
    }]);
  });

  it("initializeMessages が失敗したときは履歴を変えない", async () => {
    getResponseMock.mockRejectedValue(new Error("network"));
    const chatManager = new ChatManager();

    await expect(chatManager.initializeMessages("sk-test")).rejects.toThrow("network");
    expect(chatManager.hasMessages()).toBe(false);
  });

  it("talk は履歴に新しいメッセージを足して送り、成功したら両方を履歴に追加する", async () => {
    getResponseMock.mockResolvedValue("元気です");
    const chatManager = new ChatManager();
    chatManager.appendUserMessage("こんにちは。");
    chatManager.appendAssistantAnswer("はじめまして");

    await expect(chatManager.talk("元気？", "sk-test")).resolves.toBe("元気です");

    expect(getResponseMock).toHaveBeenCalledWith([{
      role: "user", content: "こんにちは。",
    }, {
      role: "assistant", content: "はじめまして",
    }, {
      role: "user", content: "元気？",
    }], "sk-test");
    expect(chatManager.getConversation()).toEqual(["元気です", "元気？", "はじめまして"]);
  });

  it("talk が失敗したときは履歴を変えない", async () => {
    getResponseMock.mockRejectedValue(new Error("network"));
    const chatManager = new ChatManager();
    chatManager.appendUserMessage("こんにちは。");
    chatManager.appendAssistantAnswer("はじめまして");

    await expect(chatManager.talk("元気？", "sk-test")).rejects.toThrow("network");
    expect(chatManager.getMessages()).toHaveLength(2);
  });

  it("会話が 4000 文字以上になると古いメッセージを消す", () => {
    const chatManager = new ChatManager();
    for (let i = 0; i < 10; i++) chatManager.appendUserMessage(`${i}`.repeat(1000));

    expect(chatManager.getConversation().join("").length).toBeLessThan(4000);
    expect(chatManager.getLastMessage()).toBe("9".repeat(1000));
  });
});
