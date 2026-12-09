"use client";

import type { Editor } from "@tiptap/core";
import { Loader2, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { fetchAskAi } from "@/lib/ask-ai-client";
import { insertPlainAiText } from "@/lib/insert-ai-text";
import { onInlineAiRequest, type InlineAiOpenDetail } from "@/lib/inline-ai-events";

const QUICK = [
  { label: "Continue writing", prompt: "Continue writing from the document context in the same voice." },
  { label: "Summarize", prompt: "Summarize this page in concise bullet points." },
  { label: "Action items", prompt: "List clear action items from this page." },
  { label: "Fix grammar", prompt: "Fix grammar and clarity for the selected or recent text only. Return only the improved text." },
] as const;

type Phase = "input" | "loading" | "result";

export function InlineAi({
  editor,
  documentId,
  getPageText,
}: {
  editor: Editor | null;
  documentId: string;
  getPageText: () => string;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<"caret" | "fab">("caret");
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const [insertAt, setInsertAt] = useState<{ from: number; to: number } | null>(null);
  const [phase, setPhase] = useState<Phase>("input");
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState<string | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    setPhase("input");
    setPrompt("");
    setResult("");
    setError(null);
    setInsertAt(null);
  }, []);

  const positionAtCaret = useCallback(() => {
    if (!editor) return null;
    const { from } = editor.state.selection;
    const caret = editor.view.coordsAtPos(from);
    const panelW = 420;
    const left = Math.min(
      Math.max(12, caret.left),
      window.innerWidth - panelW - 12,
    );
    const top = Math.min(caret.bottom + 8, window.innerHeight - 280);
    return { top, left };
  }, [editor]);

  const positionAtFab = useCallback(() => {
    const panelW = 420;
    return {
      top: Math.max(12, window.innerHeight - 360),
      left: Math.max(12, window.innerWidth - panelW - 88),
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
      const pos = detail.anchor === "fab" ? positionAtFab() : positionAtCaret();
      setCoords(pos);
      setOpen(true);
      setPhase("input");
      setResult("");
      setError(null);
      setPrompt(detail.preset ?? "");
      window.setTimeout(() => inputRef.current?.focus(), 0);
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
    if (!open || anchor !== "caret" || !editor) return;
    const update = () => setCoords(positionAtCaret());
    editor.on("selectionUpdate", update);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      editor.off("selectionUpdate", update);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [anchor, editor, open, positionAtCaret]);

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
            ? "Add GEMINI_API_KEY on the server."
            : "Ask AI failed."),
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

  if (!open || !coords) return null;

  return (
  <>
      <button
        type="button"
        aria-label="Close AI"
        className="fixed inset-0 z-[90] bg-black/5"
        onClick={close}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-labelledby={inputId}
        className="fixed z-[95] w-[min(420px,calc(100vw-24px))] overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-[0_16px_48px_rgba(15,15,15,0.16),0_0_0_1px_rgba(15,15,15,0.04)]"
        style={{ top: coords.top, left: coords.left }}
      >
        <div className="flex items-center gap-2 border-b border-black/[0.06] bg-gradient-to-r from-[#f7f5ff] to-[#f5f9ff] px-3 py-2.5">
          <span className="inline-flex size-7 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-black/[0.06]">
            <Sparkles className="size-4 text-[#6b4fe6]" />
          </span>
          <div className="min-w-0 flex-1">
            <p id={inputId} className="text-[13px] font-semibold text-[#37352f]">
              AI
            </p>
            <p className="truncate text-[11px] text-[#37352f]/50">
              Gemini · uses this page as context
            </p>
          </div>
          <button
            type="button"
            className="inline-flex size-7 items-center justify-center rounded-md text-[#37352f]/50 hover:bg-black/[0.05]"
            onClick={close}
          >
            <X className="size-4" />
          </button>
        </div>

        {phase === "input" ? (
          <div className="p-3">
            <textarea
              ref={inputRef}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Ask anything or tell AI what to write…"
              rows={3}
              className="w-full resize-none rounded-lg border border-black/[0.08] bg-[#fafafa] px-3 py-2 text-[14px] leading-5 text-[#37352f] outline-none placeholder:text-[#37352f]/35 focus:border-[#6b4fe6]/40 focus:bg-white"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void runAsk(prompt);
                }
              }}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="rounded-full bg-[#f1f1ef] px-2.5 py-1 text-[12px] text-[#37352f]/75 hover:bg-[#e8e8e8]"
                  onClick={() => void runAsk(item.prompt)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {error ? <p className="mt-2 text-[12px] text-[#9a4034]">{error}</p> : null}
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                className="h-8 rounded-md px-3 text-[13px] text-[#37352f]/65 hover:bg-black/[0.04]"
                onClick={close}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!prompt.trim()}
                className="h-8 rounded-md bg-[#37352f] px-3 text-[13px] font-medium text-white disabled:opacity-40"
                onClick={() => void runAsk(prompt)}
              >
                Generate
              </button>
            </div>
          </div>
        ) : null}

        {phase === "loading" ? (
          <div className="flex items-center gap-2 px-4 py-8 text-[13px] text-[#37352f]/60">
            <Loader2 className="size-4 animate-spin" />
            Writing…
          </div>
        ) : null}

        {phase === "result" ? (
          <div className="max-h-[min(50vh,320px)] overflow-y-auto p-3">
            <pre className="whitespace-pre-wrap font-sans text-[14px] leading-6 text-[#37352f]">
              {result}
            </pre>
            <div className="mt-3 flex justify-end gap-2 border-t border-black/[0.06] pt-3">
              <button
                type="button"
                className="h-8 rounded-md px-3 text-[13px] text-[#37352f]/65 hover:bg-black/[0.04]"
                onClick={() => {
                  setPhase("input");
                  setResult("");
                }}
              >
                Try again
              </button>
              <button
                type="button"
                className="h-8 rounded-md bg-[#37352f] px-3 text-[13px] font-medium text-white"
                onClick={insertResult}
              >
                Insert below
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}