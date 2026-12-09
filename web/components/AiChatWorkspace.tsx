"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Loader2, MessageSquarePlus, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { fetchChatReply } from "@/lib/ask-ai-client";
import { cn } from "@/lib/utils";

type ChatSummary = {
  id: string;
  title: string;
  documentId: string | null;
  updatedAt: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export function AiChatWorkspace() {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadChats = useCallback(async () => {
    const res = await fetch("/api/ai/chats", { credentials: "same-origin" });
    const data = (await res.json().catch(() => ({}))) as {
      chats?: ChatSummary[];
      error?: string;
    };
    if (!res.ok) {
      setError(data.error ?? "Could not load chats");
      return [];
    }
    setError(null);
    const list = data.chats ?? [];
    setChats(list);
    return list;
  }, []);

  const loadMessages = useCallback(async (chatId: string) => {
    const res = await fetch(`/api/ai/chats/${chatId}`, { credentials: "same-origin" });
    const data = (await res.json().catch(() => ({}))) as {
      messages?: ChatMessage[];
      error?: string;
    };
    if (!res.ok) {
      setError(data.error ?? "Could not load messages");
      return;
    }
    setMessages(data.messages ?? []);
  }, []);

  useEffect(() => {
    void (async () => {
      const list = await loadChats();
      if (list.length > 0) setActiveId(list[0].id);
      setBooting(false);
    })();
  }, [loadChats]);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    void loadMessages(activeId);
  }, [activeId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function newChat() {
    const res = await fetch("/api/ai/chats", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = (await res.json().catch(() => ({}))) as {
      chat?: ChatSummary;
      error?: string;
    };
    if (!res.ok || !data.chat) {
      setError(data.error ?? "Could not create chat");
      return;
    }
    setChats((current) => [data.chat!, ...current]);
    setActiveId(data.chat.id);
    setMessages([]);
    setInput("");
  }

  async function deleteChat(chatId: string) {
    await fetch(`/api/ai/chats/${chatId}`, { method: "DELETE", credentials: "same-origin" });
    const next = chats.filter((chat) => chat.id !== chatId);
    setChats(next);
    if (activeId === chatId) {
      setActiveId(next[0]?.id ?? null);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    let chatId = activeId;
    if (!chatId) {
      const res = await fetch("/api/ai/chats", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: text.slice(0, 48) }),
      });
      const data = (await res.json().catch(() => ({}))) as { chat?: ChatSummary };
      if (!res.ok || !data.chat) return;
      chatId = data.chat.id;
      setChats((current) => [data.chat!, ...current]);
      setActiveId(chatId);
    }

    setInput("");
    setLoading(true);
    setError(null);
    setMessages((current) => [
      ...current,
      {
        id: `pending-${Date.now()}`,
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      },
    ]);
    const { response, data } = await fetchChatReply({ chatId, content: text });
    setLoading(false);
    if (!response.ok) {
      setError(data.error ?? "Message failed");
      return;
    }
    await loadMessages(chatId);
    void loadChats();
  }

  if (booting) {
    return (
      <div className="flex flex-1 items-center justify-center text-[#37352f]/50">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1">
      <aside className="flex w-[260px] shrink-0 flex-col border-r border-black/[0.06] bg-[#fbfbfb]">
        <div className="flex items-center gap-2 border-b border-black/[0.06] px-3 py-3">
          <Sparkles className="size-4 text-[#37352f]/45" strokeWidth={1.75} />
          <span className="text-[14px] font-medium text-[#37352f]">Chats</span>
          <button
            type="button"
            title="New chat"
            className="ml-auto inline-flex size-8 items-center justify-center rounded-md hover:bg-black/[0.05]"
            onClick={() => void newChat()}
          >
            <MessageSquarePlus className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {chats.length === 0 ? (
            <p className="px-2 py-4 text-[13px] text-[#37352f]/45">No chats yet.</p>
          ) : (
            <ul className="space-y-0.5">
              {chats.map((chat) => (
                <li key={chat.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    className={cn(
                      "min-w-0 flex-1 truncate rounded-lg px-2.5 py-2 text-left text-[13px] text-[#37352f]",
                      activeId === chat.id ? "bg-[#e4e4e4] font-medium" : "hover:bg-black/[0.05]",
                    )}
                    onClick={() => setActiveId(chat.id)}
                  >
                    {chat.title}
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-[#37352f]/35 opacity-0 hover:bg-black/[0.05] group-hover:opacity-100"
                    onClick={() => void deleteChat(chat.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="border-t border-black/[0.06] px-3 py-2 text-[11px] leading-4 text-[#37352f]/45">
          Inline AI on pages: press <span className="font-medium">Space</span> on an empty line or use the ✨ button.
        </p>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col bg-white">
        <header className="flex h-11 shrink-0 items-center border-b border-black/[0.06] px-4">
          <h1 className="text-[14px] font-medium text-[#37352f]">
            {activeId ? chats.find((chat) => chat.id === activeId)?.title ?? "Chat" : "New conversation"}
          </h1>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
          {messages.length === 0 && !loading ? (
            <div className="mx-auto max-w-lg pt-16 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-xl border border-black/[0.06] bg-white">
                <Sparkles className="size-5 text-[#37352f]/40" strokeWidth={1.75} />
              </div>
              <h2 className="mt-4 text-[22px] font-semibold tracking-[-0.02em] text-[#37352f]">
                Ask anything
              </h2>
              <p className="mt-2 text-[14px] leading-6 text-[#37352f]/55">
                Full chat history is saved here. On any page, use Space on an empty line for inline AI.
              </p>
              <Link
                href="/dashboard"
                className="mt-4 inline-block text-[13px] font-medium text-[#6b4fe6] hover:underline"
              >
                Back to pages
              </Link>
            </div>
          ) : (
            <div className="mx-auto flex max-w-2xl flex-col gap-4">
              {messages.map((message) => (
                <ChatBubble key={message.id} role={message.role} content={message.content} />
              ))}
              {loading ? (
                <div className="flex items-center gap-2 text-[13px] text-[#37352f]/50">
                  <Loader2 className="size-4 animate-spin" />
                  Thinking…
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>
          )}
          {error ? <p className="mx-auto mt-4 max-w-2xl text-[13px] text-[#9a4034]">{error}</p> : null}
        </div>

        <div className="shrink-0 border-t border-black/[0.06] px-4 py-3">
          <ChatComposer
            input={input}
            setInput={setInput}
            onSend={() => void send()}
            disabled={loading}
          />
        </div>
      </section>
    </div>
  );
}

function ChatBubble({ role, content }: { role: "user" | "assistant"; content: string }) {
  const isUser = role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-6 whitespace-pre-wrap",
          isUser
            ? "bg-[#37352f] text-white"
            : "bg-[#f7f7f5] text-[#37352f] ring-1 ring-black/[0.06]",
        )}
      >
        {content}
      </div>
    </div>
  );
}

function ChatComposer({
  input,
  setInput,
  onSend,
  disabled,
}: {
  input: string;
  setInput: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
}) {
  return (
    <ComposerShell>
      <textarea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        rows={2}
        placeholder="Message SyncPad AI…"
        className="max-h-40 min-h-[44px] w-full resize-none bg-transparent px-3 py-2 text-[14px] leading-5 text-[#37352f] outline-none placeholder:text-[#37352f]/35"
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            onSend();
          }
        }}
      />
      <div className="flex items-center justify-between border-t border-black/[0.06] px-2 py-1.5">
        <span className="text-[11px] text-[#37352f]/40">Gemini · Enter to send</span>
        <button
          type="button"
          disabled={disabled || !input.trim()}
          className="h-8 rounded-lg bg-[#37352f] px-3 text-[13px] font-medium text-white disabled:opacity-40"
          onClick={onSend}
        >
          Send
        </button>
      </div>
    </ComposerShell>
  );
}

function ComposerShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-sm">
      {children}
    </div>
  );
}