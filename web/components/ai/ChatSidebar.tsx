"use client";

import { MoreHorizontal, PanelLeft, Pencil, Search, SquarePen, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import type { ChatSummary } from "@/components/ai/chat-types";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { groupChatsByDate } from "@/lib/chat-history-groups";
import { cn } from "@/lib/utils";

export function ChatSidebar({
  open,
  chats,
  activeId,
  onNewChat,
  onSelect,
  onDelete,
  onRename,
  onClose,
}: {
  open: boolean;
  chats: ChatSummary[];
  activeId: string | null;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const filtered = query.trim()
    ? chats.filter((chat) => chat.title.toLowerCase().includes(query.trim().toLowerCase()))
    : chats;

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 shrink-0 flex-col border-r border-black/[0.06] bg-white transition-[width] duration-200 ease-out",
        open ? "w-[260px]" : "w-0 overflow-hidden border-r-0",
      )}
    >
      <div className="flex h-[52px] items-center gap-1 px-2.5">
        <span className="min-w-0 flex-1 truncate px-1.5 text-[16px] font-semibold tracking-[-0.02em] text-[#0d0d0d]">
          SyncPad
        </span>
        <button
          type="button"
          title="Search chats"
          aria-label="Search chats"
          className="inline-flex size-8 items-center justify-center rounded-lg text-[#0d0d0d]/70 hover:bg-black/[0.05]"
          onClick={() => setSearching((value) => !value)}
        >
          <Search className="size-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          title="Hide sidebar"
          aria-label="Hide sidebar"
          className="inline-flex size-8 items-center justify-center rounded-lg text-[#0d0d0d]/70 hover:bg-black/[0.05]"
          onClick={onClose}
        >
          <PanelLeft className="size-4" strokeWidth={1.75} />
        </button>
      </div>

      {searching ? (
        <div className="px-2.5 pb-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats"
            className="h-9 w-full rounded-lg bg-[#f4f4f4] px-3 text-[14px] text-[#0d0d0d] outline-none placeholder:text-[#0d0d0d]/40"
            autoFocus
          />
        </div>
      ) : null}

      <div className="px-2.5 pb-1">
        <button
          type="button"
          onClick={onNewChat}
          className={cn(
            "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[14px] text-[#0d0d0d]",
            activeId === null ? "bg-[#ececec]" : "bg-[#f4f4f4] hover:bg-[#ececec]",
          )}
        >
          <SquarePen className="size-4 shrink-0" strokeWidth={1.75} />
          New chat
        </button>
      </div>

      <ChatHistoryGroups
        chats={filtered}
        query={query}
        activeId={activeId}
        onSelect={onSelect}
        onDelete={onDelete}
        onRename={onRename}
      />
    </aside>
  );
}

function ChatHistoryGroups({
  chats,
  query,
  activeId,
  onSelect,
  onDelete,
  onRename,
}: {
  chats: ChatSummary[];
  query: string;
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
}) {
  const groups = groupChatsByDate(chats);

  if (groups.length === 0) {
    return (
      <p className="px-4 py-8 text-[13px] leading-5 text-[#0d0d0d]/45">
        {query.trim() ? "No chats match that search." : "Your conversations will show up here."}
      </p>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pt-3 pb-3">
      {groups.map((group) => (
        <section key={group.label} className="mb-3">
          <p className="px-2.5 pt-1 pb-1.5 text-[12px] font-medium text-[#0d0d0d]/45">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.chats.map((chat) => (
              <ChatRow
                key={chat.id}
                chat={chat as ChatSummary}
                active={activeId === chat.id}
                onSelect={() => onSelect(chat.id)}
                onDelete={() => onDelete(chat.id)}
                onRename={(title) => onRename(chat.id, title)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ChatRow({
  chat,
  active,
  onSelect,
  onDelete,
  onRename,
}: {
  chat: ChatSummary;
  active: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onRename: (title: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(chat.title);

  useEffect(() => {
    if (!renaming) setDraft(chat.title);
  }, [chat.title, renaming]);

  function commitRename() {
    const next = draft.trim();
    setRenaming(false);
    if (next && next !== chat.title) onRename(next);
    else setDraft(chat.title);
  }

  return (
    <li
      className={cn(
        "group relative flex items-center rounded-lg",
        active ? "bg-[#ececec]" : "hover:bg-[#f4f4f4]",
      )}
    >
      {renaming ? (
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitRename}
          onKeyDown={(event) => {
            if (event.key === "Enter") commitRename();
            if (event.key === "Escape") {
              setDraft(chat.title);
              setRenaming(false);
            }
          }}
          className="h-9 w-full rounded-lg bg-white px-2.5 text-[14px] text-[#0d0d0d] outline-none ring-1 ring-black/15"
          autoFocus
        />
      ) : (
        <>
          <button
            type="button"
            onClick={onSelect}
            title={chat.title}
            className="min-w-0 flex-1 truncate py-2 pr-8 pl-2.5 text-left text-[14px] text-[#0d0d0d]"
          >
            {chat.title}
          </button>
          <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <PopoverTrigger
              aria-label={`Chat actions for ${chat.title}`}
              className={cn(
                "absolute top-1/2 right-1 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-[#0d0d0d]/70 hover:bg-black/[0.06]",
                menuOpen || active
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
              )}
              onClick={(event) => event.stopPropagation()}
            >
              <MoreHorizontal className="size-4" />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-40 gap-0 p-1" side="bottom" sideOffset={6}>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-black/[0.05]"
                onClick={() => {
                  setMenuOpen(false);
                  setRenaming(true);
                }}
              >
                <Pencil className="size-3.5" />
                Rename
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-[#9a4034] hover:bg-black/[0.05]"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
              >
                <Trash2 className="size-3.5" />
                Delete
              </button>
            </PopoverContent>
          </Popover>
        </>
      )}
    </li>
  );
}
