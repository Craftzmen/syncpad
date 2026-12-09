"use client";

import type { Editor } from "@tiptap/core";
import { ArrowUp, Loader2, Sparkles } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { fetchAskAi } from "@/lib/ask-ai-client";
import { insertPlainAiText } from "@/lib/insert-ai-text";
import {
  onInlineAiRequest,
  setInlineAiOpen,
  type InlineAiOpenDetail,
} from "@/lib/inline-ai-events";
import { cn } from "@/lib/utils";

const QUICK = [
  { label: "Continue writing", prompt: "Continue writing from the document context in the same voice." },
  { label: "Summarize", prompt: "Summarize this page in concise bullet points." },
  { label: "Action items", prompt: "List clear action items from this page." },
  { label: "Improve writing", prompt: "Improve clarity and tone of the relevant content. Return only the revised text." },
] as const;

type Phase = "input" | "loading" | "result";

type PanelBox = { top: number; left: number; width: number };

export function InlineAi({
  editor,
  documentId,
  getPageText,
}: {
  editor: Editor | null;
  documentId: string;
  getPageText: () => string;
}) {
  const labelId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<"caret" | "fab">("caret");
  const [box, setBox] = useState<PanelBox | null>(null);
  const [insertAt, setInsertAt] = useState<{ from: number; to: number } | null>(null);
  const [phase, setPhase] = useState<Phase>("input");
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState<string | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    setInlineAiOpen(false);
    setPhase("input");
    setPrompt("");
    setResult("");
    setError(null);
    setInsertAt(null);
    setBox(null);
  }, []);

  const editorColumn = useCallback(() => {
    if (!editor) return null;
    const article = editor.view.dom.closest("article");
    const el = article instanceof HTMLElement ? article : editor.view.dom.parentElement;
    return el?.getBoundingClientRect() ?? editor.view.dom.getBoundingClientRect();
  }, [editor]);

  const positionAtCaret = useCallback((): PanelBox | null => {
    if (!editor) return null;
    const column = editorColumn();
    if (!column) return null;
    const { from } = editor.state.selection;
    const caret = editor.view.coordsAtPos(from);
    const width = Math.min(column.width - 8, 620);
    const left = column.left + Math.max(0, (column.width - width) / 2);
    const top = Math.min(caret.bottom + 4, window.innerHeight - 240);
    return { top, left, width };
  }, [editor, editorColumn]);

  const positionAtFab = useCallback((): PanelBox => {
    const width = Math.min(400, window.innerWidth - 32);
    return {
      width,
      left: window.innerWidth - width - 16,
      top: window.innerHeight - 200,
    };
  }, []);

  const openPanel = useCallback(
    (detail: InlineAiOpenDetail) => {
      if (!editor) return;
      let range = detail.deleteRange;
      if (range) {
        editor.chain().focus().deleteRange(range).run();
      } else {
        range = { from: editor.state.selection.from, to: editor.state.selection.to };
      }
      setInsertAt(range);
      setAnchor(detail.anchor ?? "caret");
      setBox(detail.anchor === "fab" ? positionAtFab() : positionAtCaret());
      setOpen(true);
      setInlineAiOpen(true);
      setPhase("input");
      setResult("");
      setError(null);
      setPrompt(detail.preset ?? "");
      window.setTimeout(() => {
        inputRef.current?.focus();
        resizeInput(inputRef.current);
      }, 0);
    },
    [editor, positionAtCaret, positionAtFab],
  );

  useEffect(() => onInlineAiRequest(openPanel), [openPanel]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, open]);

  useEffect(() => {
    if (!open || !editor) return;
    const update = () => {
      setBox(anchor === "fab" ? positionAtFab() : positionAtCaret());
    };
    update();
    editor.on("selectionUpdate", update);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      editor.off("selectionUpdate", update);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [anchor, editor, open, positionAtCaret, positionAtFab]);

  async function runAsk(task: string) {
    const trimmed = task.trim();
    if (!trimmed || !insertAt) return;
    setPhase("loading");
    setError(null);
    const { from, to } = editor!.state.selection;
    const selected =
      from !== to ? editor!.state.doc.textBetween(from, to, "\n") : "";
    const context = [getPageText(), selected ? `Selection:\n${selected}` : ""]
      .filter(Boolean)
      .join("\n\n");

    const { response, data } = await fetchAskAi({
      documentId,
      prompt: trimmed,
      context,
    });

    if (!response.ok || !data.text) {
      setError(
        data.error ??
          (response.status === 503
            ? "AI is not configured on the server."
            : "Something went wrong. Try again."),
      );
      setPhase("input");
      return;
    }
    setResult(data.text);
    setPhase("result");
  }

  function insertResult() {
    if (!editor || !result || !insertAt) return;
    insertPlainAiText(editor, result, insertAt);
    close();
  }

  if (!open || !box) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Dismiss"
        className={cn(
          "fixed inset-0 z-[88]",
          anchor === "fab" ? "bg-black/[0.12]" : "bg-transparent",
        )}
        onClick={close}
      />
      <div
        role="dialog"
        aria-labelledby={labelId}
        className="syncpad-inline-ai fixed z-[92] overflow-hidden rounded-[10px] border border-black/[0.09] bg-white shadow-[0_12px_36px_rgba(15,15,15,0.14),0_0_0_1px_rgba(15,15,15,0.03)]"
        style={{ top: box.top, left: box.left, width: box.width }}
      >
        {phase === "input" || phase === "loading" ? (
          <div className="p-2.5">
            <h2 id={labelId} className="sr-only">
              Ask AI
            </h2>
            <div className="flex items-end gap-2">
              <Sparkles
                className="mb-2 size-4 shrink-0 text-[#37352f]/35"
                strokeWidth={1.75}
              />
              <textarea
                ref={inputRef}
                value={prompt}
                disabled={phase === "loading"}
                onChange={(event) => {
                  setPrompt(event.target.value);
                  resizeInput(event.target);
                }}
                placeholder="Ask AI anything…"
                rows={1}
                className="max-h-32 min-h-[28px] flex-1 resize-none border-0 bg-transparent py-1 text-[15px] leading-[1.45] text-[#37352f] outline-none placeholder:text-[#37352f]/30 disabled:opacity-60"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    if (phase !== "loading" && prompt.trim()) void runAsk(prompt);
                  }
                }}
              />
              <button
                type="button"
                disabled={phase === "loading" || !prompt.trim()}
                aria-label="Send"
                className="mb-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#37352f] text-white disabled:bg-[#37352f]/25"
                onClick={() => void runAsk(prompt)}
              >
                {phase === "loading" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ArrowUp className="size-4" strokeWidth={2} />
                )}
              </button>
            </div>
            {error ? <p className="mt-2 pl-6 text-[12px] text-[#9a4034]">{error}</p> : null}
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 pl-6 text-[12px] text-[#37352f]/50">
              {QUICK.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={phase === "loading"}
                  className="hover:text-[#37352f] disabled:opacity-40"
                  onClick={() => {
                    setPrompt(item.label);
                    void runAsk(item.prompt);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="mt-2 pl-6 text-[11px] text-[#37352f]/35">
              Enter to send · Esc to close
            </p>
          </div>
        ) : null}

        {phase === "result" ? (
          <div>
            <div className="max-h-[min(45vh,280px)] overflow-y-auto px-4 py-3">
              <p className="mb-2 text-[11px] font-medium tracking-wide text-[#37352f]/40 uppercase">
                Preview
              </p>
              <div className="text-[15px] leading-[1.55] whitespace-pre-wrap text-[#37352f]">
                {result}
              </div>
            </div>
            <div className="flex items-center justify-end gap-1 border-t border-black/[0.06] px-2 py-1.5">
              <button
                type="button"
                className="rounded-md px-2.5 py-1.5 text-[13px] text-[#37352f]/60 hover:bg-black/[0.04]"
                onClick={close}
              >
                Discard
              </button>
              <button
                type="button"
                className="rounded-md px-2.5 py-1.5 text-[13px] text-[#37352f]/60 hover:bg-black/[0.04]"
                onClick={() => {
                  setPhase("input");
                  setResult("");
                }}
              >
                Edit prompt
              </button>
              <button
                type="button"
                className="rounded-md bg-[#37352f] px-3 py-1.5 text-[13px] font-medium text-white hover:opacity-90"
                onClick={insertResult}
              >
                Insert
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

function resizeInput(element: HTMLTextAreaElement | null) {
  if (!element) return;
  element.style.height = "0";
  element.style.height = `${element.scrollHeight}px`;
}