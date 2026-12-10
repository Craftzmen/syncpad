"use client";

import type { RefObject } from "react";
import { ArrowUp, Briefcase, Paperclip, Plus, Sparkles, Square, Table2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AttachmentCard } from "@/components/ai/AttachmentCard";
import type { ChatAttachmentPayload } from "@/lib/ai-attachments";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const DOCUMENT_PROMPTS = [
  { icon: Table2, label: "Extract tables" },
  { icon: Briefcase, label: "Create an executive brief" },
  { icon: Sparkles, label: "Summarize" },
] as const;

const IMAGE_PROMPTS = [
  { icon: Sparkles, label: "Describe this image" },
  { icon: Table2, label: "Extract the text" },
] as const;

export function ChatComposer({
  inputRef,
  input,
  setInput,
  files,
  onFiles,
  onRemoveFile,
  onSend,
  onSuggest,
  onStop,
  disabled,
  streaming,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  input: string;
  setInput: (value: string) => void;
  files: ChatAttachmentPayload[];
  onFiles: (files: FileList | File[]) => void;
  onRemoveFile: (id: string) => void;
  onSend: () => void;
  onSuggest?: (text: string) => void;
  onStop: () => void;
  disabled: boolean;
  streaming?: boolean;
}) {
  const pickRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const hasFiles = files.length > 0;
  const canSend = !disabled && !streaming && (input.trim().length > 0 || hasFiles);
  const showAction = canSend || Boolean(streaming);
  const pill = !expanded && !hasFiles;
  const prompts = hasFiles
    ? files.some((file) => !file.mimeType.startsWith("image/"))
      ? DOCUMENT_PROMPTS
      : IMAGE_PROMPTS
    : [];

  useEffect(() => {
    const element = inputRef.current;
    if (!element) return;
    if (!input) {
      element.style.height = "24px";
      setExpanded(hasFiles);
    }
  }, [input, hasFiles, inputRef]);

  function grow(element: HTMLTextAreaElement) {
    element.style.height = "0px";
    const next = Math.min(element.scrollHeight, 200);
    element.style.height = `${next}px`;
    setExpanded(next > 32 || hasFiles);
  }

  const fileInput = (
    <input
      ref={pickRef}
      type="file"
      className="hidden"
      multiple
      accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,.pdf,.txt"
      onChange={(event) => {
        if (event.target.files?.length) onFiles(event.target.files);
        event.target.value = "";
      }}
    />
  );

  const addButton = (
    <Popover open={menuOpen} onOpenChange={setMenuOpen}>
      <PopoverTrigger
        aria-label="Add files"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[#0d0d0d] hover:bg-black/[0.05]"
      >
        <Plus className="size-[18px]" strokeWidth={1.75} />
      </PopoverTrigger>
      <PopoverContent side="top" align="start" sideOffset={8} className="w-56 gap-0 p-1">
        <button
          type="button"
          className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[14px] text-[#0d0d0d] hover:bg-black/[0.05]"
          onClick={() => {
            setMenuOpen(false);
            pickRef.current?.click();
          }}
        >
          <Paperclip className="size-4" strokeWidth={1.75} />
          Add photos & files
        </button>
      </PopoverContent>
    </Popover>
  );

  const sendButton = showAction ? (
    <button
      type="button"
      aria-label={streaming ? "Stop generating" : "Send"}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#0d0d0d] text-white"
      onClick={streaming ? onStop : onSend}
    >
      {streaming ? (
        <Square className="size-3 fill-current" />
      ) : (
        <ArrowUp className="size-4" strokeWidth={2.25} />
      )}
    </button>
  ) : null;

  return (
    <div className="relative mx-auto w-full max-w-[720px]">
      {fileInput}
      <div
        className={cn(
          "border border-[#e5e5e5] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)]",
          pill ? "rounded-full" : "rounded-[24px]",
        )}
      >
        {hasFiles ? (
          <>
            <div className="flex gap-2 overflow-x-auto px-3 pt-3">
              {files.map((file) => (
                <AttachmentCard
                  key={file.id}
                  file={file}
                  onRemove={() => onRemoveFile(file.id)}
                />
              ))}
            </div>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                grow(event.target);
              }}
              rows={1}
              placeholder="Ask SyncPad"
              className="max-h-[200px] min-h-12 w-full resize-none border-0 bg-transparent px-4 pt-3 pb-1 text-[16px] leading-6 text-[#0d0d0d] outline-none placeholder:text-[#8d8d8d]"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (canSend) onSend();
                }
              }}
            />
            <div className="flex items-center justify-between px-2 pt-1 pb-2">
              {addButton}
              {sendButton}
            </div>
          </>
        ) : (
          <div
            className={cn(
              "flex gap-1 pl-1.5",
              showAction ? "pr-1.5" : "pr-4",
              pill ? "h-[52px] items-center" : "items-end py-1.5",
            )}
          >
            {addButton}
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                grow(event.target);
              }}
              rows={1}
              placeholder="Ask SyncPad"
              className="max-h-[200px] min-h-6 flex-1 resize-none border-0 bg-transparent py-0 text-[16px] leading-6 text-[#0d0d0d] outline-none placeholder:text-[#8d8d8d]"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (canSend) onSend();
                }
              }}
            />
            {sendButton}
          </div>
        )}
      </div>

      {!streaming && prompts.length > 0 ? (
        <div className="mt-2 flex flex-col px-1">
          {prompts.map((prompt) => (
            <button
              key={prompt.label}
              type="button"
              className="flex items-center gap-3 rounded-lg px-2 py-2 text-left text-[14px] whitespace-nowrap text-[#0d0d0d]/75 hover:bg-black/[0.04]"
              onClick={() => onSuggest?.(prompt.label)}
            >
              <prompt.icon className="size-4 shrink-0 text-[#0d0d0d]/55" strokeWidth={1.75} />
              {prompt.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
