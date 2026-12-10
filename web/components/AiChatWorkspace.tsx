"use client";

import { Loader2, PanelLeft } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { ChatComposer } from "@/components/ai/ChatComposer";
import { ChatSidebar } from "@/components/ai/ChatSidebar";
import { ChatThread } from "@/components/ai/ChatThread";
import type { ChatMessage, ChatSummary } from "@/components/ai/chat-types";
import {
  filesToAttachments,
  parseAttachmentsJson,
  type ChatAttachmentPayload,
} from "@/lib/ai-attachments";
import { streamChatMessage } from "@/lib/ask-ai-client";
import { cn } from "@/lib/utils";

export function AiChatWorkspace() {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [files, setFiles] = useState<ChatAttachmentPayload[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [booting, setBooting] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [pageDrag, setPageDrag] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestRef = useRef(0);
  const seenChat = useRef<string | null>(null);
  const dragDepth = useRef(0);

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
    const list = data.chats ?? [];
    setChats(list);
    return list;
  }, []);

  const loadMessages = useCallback(async (chatId: string) => {
    const res = await fetch(`/api/ai/chats/${chatId}`, { credentials: "same-origin" });
    const data = (await res.json().catch(() => ({}))) as {
      messages?: Array<{
        id: string;
        role: "user" | "assistant";
        content: string;
        createdAt: string;
        attachments?: string | null;
      }>;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error ?? "Could not load messages");
    }
    return (data.messages ?? []).map((row) => ({
      id: row.id,
      role: row.role,
      content: row.content,
      createdAt:
        typeof row.createdAt === "string" ? row.createdAt : new Date(row.createdAt).toISOString(),
      attachments: parseAttachmentsJson(row.attachments),
    }));
  }, []);

  useEffect(() => {
    void (async () => {
      await loadChats();
      setBooting(false);
    })();
  }, [loadChats]);

  useEffect(() => {
    if (!activeId) {
      if (!streaming) setMessages([]);
      seenChat.current = null;
      return;
    }
    if (streaming) {
      seenChat.current = activeId;
      return;
    }
    const switched = seenChat.current !== activeId;
    seenChat.current = activeId;
    let cancelled = false;
    if (switched) {
      setMessages([]);
      setError(null);
    }
    setMessagesLoading(true);
    void (async () => {
      try {
        const next = await loadMessages(activeId);
        if (!cancelled) setMessages(next);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Could not load messages");
        }
      } finally {
        if (!cancelled) setMessagesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeId, streaming, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  function stop() {
    requestRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setMessages((current) =>
      current.map((message) =>
        message.streaming ? { ...message, streaming: false } : message,
      ),
    );
  }

  function newChat() {
    stop();
    setActiveId(null);
    setMessages([]);
    setInput("");
    setFiles([]);
    setError(null);
    inputRef.current?.focus();
  }

  function selectChat(id: string) {
    if (id === activeId) return;
    stop();
    setInput("");
    setFiles([]);
    setActiveId(id);
  }

  async function ensureChat(text: string) {
    if (activeId) return activeId;
    const res = await fetch("/api/ai/chats", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: text.slice(0, 48) || "New chat" }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      chat?: ChatSummary;
      error?: string;
    };
    if (!res.ok || !data.chat) {
      setError(data.error ?? "Could not start a chat");
      return null;
    }
    setChats((current) => [data.chat!, ...current.filter((chat) => chat.id !== data.chat!.id)]);
    setActiveId(data.chat.id);
    return data.chat.id;
  }

  async function deleteChat(chatId: string) {
    const res = await fetch(`/api/ai/chats/${chatId}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not delete chat");
      return;
    }
    const next = chats.filter((chat) => chat.id !== chatId);
    setChats(next);
    if (activeId === chatId) {
      stop();
      setActiveId(null);
      setMessages([]);
    }
  }

  async function renameChat(chatId: string, title: string) {
    const res = await fetch(`/api/ai/chats/${chatId}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not rename chat");
      return;
    }
    setChats((current) =>
      current.map((chat) => (chat.id === chatId ? { ...chat, title } : chat)),
    );
  }

  async function addFiles(fileList: FileList | File[]) {
    try {
      const next = await filesToAttachments(fileList);
      setFiles((current) => [...current, ...next].slice(0, 6));
      setError(null);
    } catch (attachmentError) {
      setError(
        attachmentError instanceof Error ? attachmentError.message : "Could not attach file",
      );
    }
  }

  async function send(draft?: string) {
    const text = (draft ?? input).trim();
    if (streaming) return;
    if (!text && files.length === 0) return;

    const chatId = await ensureChat(text || files[0]?.name || "Chat");
    if (!chatId) return;

    const outgoingFiles = [...files];
    const requestId = ++requestRef.current;
    const userId = `user-${requestId}`;
    const assistantId = `assistant-${requestId}`;
    const controller = new AbortController();
    abortRef.current = controller;

    setInput("");
    setFiles([]);
    setStreaming(true);
    setError(null);
    setMessages((current) => [
      ...current,
      {
        id: userId,
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
        attachments: outgoingFiles.length > 0 ? outgoingFiles : undefined,
      },
      {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
        streaming: true,
      },
    ]);

    await streamChatMessage(
      chatId,
      {
        content: text,
        attachments: outgoingFiles.length > 0 ? outgoingFiles : undefined,
        signal: controller.signal,
      },
      {
        onDelta: (delta) => {
          if (requestRef.current !== requestId) return;
          setMessages((current) =>
            current.map((message) =>
              message.id === assistantId
                ? { ...message, content: message.content + delta }
                : message,
            ),
          );
        },
        onDone: ({ message, title }) => {
          if (requestRef.current !== requestId) return;
          setMessages((current) =>
            current.map((row) =>
              row.id === assistantId
                ? {
                    id: message.id,
                    role: "assistant",
                    content: message.content,
                    createdAt: new Date().toISOString(),
                    streaming: false,
                  }
                : row,
            ),
          );
          if (title) {
            setChats((current) =>
              current.map((chat) =>
                chat.id === chatId ? { ...chat, title, updatedAt: new Date().toISOString() } : chat,
              ),
            );
          }
          setStreaming(false);
          abortRef.current = null;
        },
        onError: (message) => {
          if (requestRef.current !== requestId) return;
          setError(message);
          setMessages((current) => current.filter((row) => row.id !== assistantId));
          setStreaming(false);
          abortRef.current = null;
        },
      },
    );

    if (requestRef.current === requestId) {
      setStreaming(false);
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId ? { ...message, streaming: false } : message,
        ),
      );
      abortRef.current = null;
    }
  }

  function hasFiles(event: React.DragEvent) {
    return [...event.dataTransfer.types].includes("Files");
  }

  const isHome = !activeId && messages.length === 0 && !streaming;

  if (booting) {
    return (
      <div className="flex flex-1 items-center justify-center text-[#0d0d0d]/40">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  return (
    <div
      className="flex h-full min-h-0 w-full"
      onDragEnter={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        dragDepth.current += 1;
        setPageDrag(true);
      }}
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setPageDrag(false);
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        dragDepth.current = 0;
        setPageDrag(false);
        if (event.dataTransfer.files.length > 0) void addFiles(event.dataTransfer.files);
      }}
    >
      <ChatSidebar
        open={sidebarOpen}
        chats={chats}
        activeId={activeId}
        onNewChat={newChat}
        onSelect={selectChat}
        onDelete={(id) => void deleteChat(id)}
        onRename={(id, title) => void renameChat(id, title)}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="relative flex min-w-0 flex-1 flex-col bg-white">
        {pageDrag ? (
          <div className="pointer-events-none absolute inset-3 z-20 flex items-center justify-center rounded-3xl border-2 border-dashed border-black/20 bg-white/85 text-[15px] text-[#0d0d0d]/70">
            Drop files to attach
          </div>
        ) : null}

        {!sidebarOpen ? (
          <button
            type="button"
            className="absolute top-3 left-3 z-10 inline-flex size-9 items-center justify-center rounded-lg text-[#0d0d0d]/70 hover:bg-black/[0.05]"
            aria-label="Show sidebar"
            onClick={() => setSidebarOpen(true)}
          >
            <PanelLeft className="size-4" strokeWidth={1.75} />
          </button>
        ) : null}

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            isHome && "items-center justify-center px-4 pb-[12vh]",
          )}
        >
          {isHome ? (
            <>
              <h2 className="text-center text-[28px] font-medium tracking-[-0.03em] text-[#0d0d0d]">
                How can I help?
              </h2>
              <p className="mt-3 mb-7 text-center text-[15px] text-[#0d0d0d]/45">
                I can write with you, or create a note, checklist, or board.
              </p>
            </>
          ) : (
            <div className="min-h-0 w-full flex-1 overflow-y-auto">
              {messagesLoading && messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-[#0d0d0d]/35">
                  <Loader2 className="size-5 animate-spin" />
                </div>
              ) : (
                <ChatThread messages={messages} />
              )}
              <div ref={bottomRef} className="h-px" />
            </div>
          )}

          <div className={cn("w-full", isHome ? "max-w-[720px]" : "px-4 pt-2 pb-4")}>
            <ChatComposer
              inputRef={inputRef}
              input={input}
              setInput={setInput}
              files={files}
              onFiles={(fileList) => void addFiles(fileList)}
              onRemoveFile={(id) => setFiles((current) => current.filter((file) => file.id !== id))}
              onSend={() => void send()}
              onSuggest={(text) => void send(text)}
              onStop={stop}
              disabled={false}
              streaming={streaming}
            />
            {error ? (
              <p className="mx-auto mt-3 max-w-[680px] text-center text-[13px] text-[#9a4034]">
                {error}
              </p>
            ) : null}
            {isHome ? null : (
              <p className="mx-auto mt-2 max-w-[680px] text-center text-[12px] text-[#0d0d0d]/40">
                SyncPad can make mistakes. Check important information.
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
