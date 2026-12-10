"use client";

import type { Editor } from "@tiptap/core";
import { ArrowUp, List, ListChecks, Loader2, PenLine, Sparkles, WandSparkles } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { AssistantMarkdown } from "@/components/ai/AssistantMarkdown";
import { fetchAskAi } from "@/lib/ask-ai-client";
import { insertPlainAiText } from "@/lib/insert-ai-text";
import {
  onInlineAiRequest,
  setInlineAiOpen,
  type InlineAiOpenDetail,
} from "@/lib/inline-ai-events";
import { cn } from "@/lib/utils";

const QUICK = [
  {
    label: "Continue writing",
    prompt: "Continue writing from the document context in the same voice.",
    icon: PenLine,
  },
  {
    label: "Summarize",
    prompt: "Summarize this page in concise bullet points.",
    icon: List,
  },
  {
    label: "Action items",
    prompt: "List clear action items from this page.",
    icon: ListChecks,
  },
  {
    label: "Improve writing",
    prompt: "Improve clarity and tone of the relevant content. Return only the revised text.",
    icon: WandSparkles,
  },
] as const;

const PANEL_WIDTH = 440;
const PANEL_HEIGHT = 292;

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
    const width = Math.min(PANEL_WIDTH, Math.max(280, column.width - 8));
    const left = Math.min(
      Math.max(12, column.left),
      window.innerWidth - width - 12,
    );
    const below = caret.bottom + 12;
    const above = caret.top - 12 - PANEL_HEIGHT;
    const top =
      below + PANEL_HEIGHT > window.innerHeight - 12 && above > 12 ? above : below;
    return { top: Math.max(12, top), left, width };
  }, [editor, editorColumn]);

  const positionAtFab = useCallback((): PanelBox => {
    const width = Math.min(PANEL_WIDTH, window.innerWidth - 32);
    return {
      width,
      left: window.innerWidth - width - 20,
      top: Math.max(12, window.innerHeight - PANEL_HEIGHT - 76),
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
        className="syncpad-inline-ai fixed z-[92] overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-[0_16px_50px_rgba(15,15,15,0.16)]"
        style={{ top: box.top, left: box.left, width: box.width }}
      >
        {phase === "input" || phase === "loading" ? (
          <div>
            <h2 id={labelId} className="sr-only">
              Ask AI
            </h2>
            <div className="flex items-end gap-2 px-3 pt-3 pb-2">
              <Sparkles
                className="mb-2.5 size-4 shrink-0 text-[#0d0d0d]/45"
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
                placeholder="Ask AI to edit or write…"
                rows={1}
                className="max-h-32 min-h-9 flex-1 resize-none border-0 bg-transparent py-1.5 text-[15px] leading-6 text-[#0d0d0d] outline-none placeholder:text-[#0d0d0d]/35 disabled:opacity-60"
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
                className="mb-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#0d0d0d] text-white disabled:bg-[#0d0d0d]/20"
                onClick={() => void runAsk(prompt)}
              >
                {phase === "loading" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ArrowUp className="size-4" strokeWidth={2.25} />
                )}
              </button>
            </div>
            {error ? <p className="px-4 pb-2 text-[13px] text-[#9a4034]">{error}</p> : null}
            <div className="mx-3 border-t border-black/[0.06]" />
            {phase === "loading" ? (
              <p className="ai-thinking mx-3 my-3">Thinking</p>
            ) : (
              <div className="p-1.5">
                {QUICK.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[14px] text-[#0d0d0d] hover:bg-[#f4f4f4]"
                    onClick={() => {
                      setPrompt(item.label);
                      void runAsk(item.prompt);
                    }}
                  >
                    <item.icon className="size-4 shrink-0 text-[#0d0d0d]/50" strokeWidth={1.75} />
                    {item.label}
                  </button>
                ))}
              </div>
            )}
            <p className="px-3.5 pb-2.5 text-[11px] text-[#0d0d0d]/35">
              Enter to send · Esc to close
            </p>
          </div>
        ) : null}

        {phase === "result" ? (
          <div>
            <div className="max-h-[min(46vh,320px)] overflow-y-auto px-4 py-3">
              <AssistantMarkdown text={result} />
            </div>
            <div className="flex items-center justify-end gap-1.5 border-t border-black/[0.06] px-2.5 py-2">
              <button
                type="button"
                className="rounded-lg px-2.5 py-1.5 text-[13px] text-[#0d0d0d]/60 hover:bg-black/[0.04]"
                onClick={close}
              >
                Discard
              </button>
              <button
                type="button"
                className="rounded-lg px-2.5 py-1.5 text-[13px] text-[#0d0d0d]/70 hover:bg-black/[0.04]"
                onClick={() => {
                  setPhase("input");
                  setResult("");
                }}
              >
                Try again
              </button>
              <button
                type="button"
                className="rounded-lg bg-[#0d0d0d] px-3 py-1.5 text-[13px] font-medium text-white"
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