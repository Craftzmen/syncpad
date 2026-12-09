"use client";

import type { ReactNode, RefObject } from "react";
import Link from "next/link";
import {
  ArrowUp,
  Loader2,
  PanelLeftClose,
  Plus,
  SquarePen,
  Trash2,
} from "lucide-react";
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

export function AiChatWorkspace({
  userName,
  userImage,
}: {
  userName?: string | null;
  userImage?: string | null;
}) {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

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
    if (messages.length > 0 || loading) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading]);

  function newChat() {
    setActiveId(null);
    setMessages([]);
    setInput("");
    setError(null);
    inputRef.current?.focus();
  }

  async function ensureChat(text: string) {
    if (activeId) return activeId;
    const res = await fetch("/api/ai/chats", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: text.slice(0, 48) }),
    });
    const data = (await res.json().catch(() => ({}))) as { chat?: ChatSummary };
    if (!res.ok || !data.chat) return null;
    setChats((current) => [data.chat!, ...current]);
    setActiveId(data.chat.id);
    return data.chat.id;
  }

  async function deleteChat(chatId: string) {
    await fetch(`/api/ai/chats/${chatId}`, { method: "DELETE", credentials: "same-origin" });
    const next = chats.filter((chat) => chat.id !== chatId);
    setChats(next);
    if (activeId === chatId) {
      setActiveId(next[0]?.id ?? null);
      setMessages([]);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const chatId = await ensureChat(text);
    if (!chatId) return;

    setInput("");
    resizeInput(inputRef.current);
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

  const hasThread = messages.length > 0 || loading;
  const initial = (userName?.trim()?.[0] ?? "S").toUpperCase();

  if (booting) {
    return (
      <div className="flex flex-1 items-center justify-center text-[#37352f]/45">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full">
      <aside
        className={cn(
          "flex shrink-0 flex-col border-r border-black/[0.06] bg-[#f7f7f5] transition-[width] duration-200",
          sidebarOpen ? "w-[260px]" : "w-0 overflow-hidden border-r-0",
        )}
      >
        <div className="flex h-12 items-center gap-2 px-3">
          <Link
            href="/dashboard"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#37352f] text-[11px] font-bold text-white"
            title="Back to SyncPad"
          >
            S
          </Link>
          <span className="text-[14px] font-semibold text-[#37352f]">SyncPad AI</span>
        </div>
        <NewChatButton onClick={newChat} />
        <ChatHistoryList
          chats={chats}
          activeId={activeId}
          onSelect={setActiveId}
          onDelete={(id) => void deleteChat(id)}
        />
        <div className="mt-auto border-t border-black/[0.06] p-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-[#37352f]/70 hover:bg-black/[0.04]"
          >
            <SquarePen className="size-4 shrink-0" strokeWidth={1.75} />
            Back to pages
          </Link>
          <div className="mt-2 flex items-center gap-2 px-2 py-1">
            {userImage ? (
              <img src={userImage} alt="" className="size-7 rounded-full object-cover" />
            ) : (
              <span className="flex size-7 items-center justify-center rounded-full bg-[#e8e8e8] text-[12px] font-medium">
                {initial}
              </span>
            )}
            <span className="truncate text-[13px] text-[#37352f]/80">{userName ?? "You"}</span>
          </div>
        </div>
      </aside>

      <main className="relative flex min-w-0 flex-1 flex-col bg-white">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-black/[0.06] px-3">
          <button
            type="button"
            className="inline-flex size-8 items-center justify-center rounded-md text-[#37352f]/60 hover:bg-black/[0.04]"
            onClick={() => setSidebarOpen((value) => !value)}
            aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          >
            <PanelLeftClose className={cn("size-4", !sidebarOpen && "rotate-180")} />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-[14px] font-medium text-[#37352f]">
            {activeId
              ? (chats.find((chat) => chat.id === activeId)?.title ?? "Chat")
              : "New chat"}
          </h1>
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-black/[0.08] px-2.5 text-[13px] text-[#37352f] hover:bg-black/[0.03]"
            onClick={newChat}
          >
            <Plus className="size-3.5" />
            New
          </button>
        </header>

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            hasThread ? "justify-start" : "justify-center",
          )}
        >
          {!hasThread ? (
            <div className="mx-auto w-full max-w-[640px] px-4 pb-8">
              <h2 className="text-center text-[28px] font-semibold tracking-[-0.03em] text-[#37352f]">
                What can I help with?
              </h2>
              <p className="mt-2 text-center text-[14px] text-[#37352f]/50">
                Chats are saved to your account. On a page, press Space on an empty line for inline AI.
              </p>
              <div className="mt-8">
                <MessageComposer
                  inputRef={inputRef}
                  input={input}
                  setInput={setInput}
                  onSend={() => void send()}
                  disabled={loading}
                  large
                />
              </div>
              {error ? <p className="mt-3 text-center text-[13px] text-[#9a4034]">{error}</p> : null}
            </div>
          ) : (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="mx-auto flex max-w-[640px] flex-col gap-6 px-4 py-8">
                  {messages.map((message) => (
                    <ThreadMessage key={message.id} role={message.role} content={message.content} />
                  ))}
                  {loading ? (
                    <div className="flex items-center gap-2 text-[14px] text-[#37352f]/45">
                      <Loader2 className="size-4 animate-spin" />
                      Thinking…
                    </div>
                  ) : null}
                  <div ref={bottomRef} />
                </div>
                {error ? (
                  <p className="mx-auto max-w-[640px] px-4 pb-2 text-[13px] text-[#9a4034]">{error}</p>
                ) : null}
              </div>
              <div className="shrink-0 border-t border-black/[0.04] bg-white/80 px-4 py-4 backdrop-blur-sm">
                <MessageComposer
                  inputRef={inputRef}
                  input={input}
                  setInput={setInput}
                  onSend={() => void send()}
                  disabled={loading}
                />
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function NewChatButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="px-2 pb-2">
      <button
        type="button"
        onClick={onClick}
        className="flex h-9 w-full items-center gap-2 rounded-lg border border-black/[0.08] bg-white px-3 text-[13px] font-medium text-[#37352f] shadow-[0_1px_2px_rgba(15,15,15,0.04)] hover:bg-[#fafafa]"
      >
        <Plus className="size-4" strokeWidth={1.75} />
        New chat
      </button>
    </div>
  );
}

function ChatHistoryList({
  chats,
  activeId,
  onSelect,
  onDelete,
}: {
  chats: ChatSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
      {chats.length === 0 ? (
        <p className="px-2 py-6 text-[12px] leading-5 text-[#37352f]/40">
          Your conversations will appear here.
        </p>
      ) : (
        <ul className="space-y-0.5">
          {chats.map((chat) => (
            <li key={chat.id} className="group flex items-center">
              <button
                type="button"
                onClick={() => onSelect(chat.id)}
                className={cn(
                  "min-w-0 flex-1 truncate rounded-lg px-2.5 py-2 text-left text-[13px] text-[#37352f]",
                  activeId === chat.id ? "bg-[#ebebea] font-medium" : "hover:bg-black/[0.05]",
                )}
              >
                {chat.title}
              </button>
              <button
                type="button"
                title="Delete chat"
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-[#37352f]/35 opacity-0 hover:bg-black/[0.06] group-hover:opacity-100"
                onClick={() => onDelete(chat.id)}
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ThreadMessage({ role, content }: { role: "user" | "assistant"; content: string }) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[90%] rounded-2xl bg-[#37352f] px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap text-white">
          {content}
        </div>
      </div>
    );
  }
  return (
    <div className="text-[15px] leading-[1.65] whitespace-pre-wrap text-[#37352f]">{content}</div>
  );
}

function MessageComposer({
  inputRef,
  input,
  setInput,
  onSend,
  disabled,
  large,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  input: string;
  setInput: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
  large?: boolean;
}) {
  return (
    <ComposerShell elevated={large}>
      <textarea
        ref={inputRef}
        value={input}
        onChange={(event) => {
          setInput(event.target.value);
          resizeInput(event.target);
        }}
        rows={large ? 2 : 1}
        placeholder="Message SyncPad AI…"
        className="max-h-40 min-h-[44px] w-full resize-none bg-transparent px-4 py-3 text-[15px] leading-6 text-[#37352f] outline-none placeholder:text-[#37352f]/35"
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            onSend();
          }
        }}
      />
      <div className="flex items-center justify-between px-3 pb-2">
        <span className="text-[11px] text-[#37352f]/35">Gemini</span>
        <button
          type="button"
          disabled={disabled || !input.trim()}
          aria-label="Send message"
          className="inline-flex size-8 items-center justify-center rounded-lg bg-[#37352f] text-white disabled:opacity-30"
          onClick={onSend}
        >
          {disabled ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ArrowUp className="size-4" strokeWidth={2} />
          )}
        </button>
      </div>
    </ComposerShell>
  );
}

function ComposerShell({ children, elevated }: { children: ReactNode; elevated?: boolean }) {
  return (
    <div
      className={cn(
        "mx-auto max-w-[640px] overflow-hidden rounded-2xl border border-black/[0.1] bg-white",
        elevated && "shadow-[0_8px_30px_rgba(15,15,15,0.08)]",
      )}
    >
      {children}
    </div>
  );
}

function resizeInput(element: HTMLTextAreaElement | null) {
  if (!element) return;
  element.style.height = "0";
  element.style.height = `${element.scrollHeight}px`;
}