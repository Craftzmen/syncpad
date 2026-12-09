import type { Editor, Range } from "@tiptap/core";

import { askText } from "@/components/editor/editor-prompt";
import { calloutFromText, placeContent } from "@/components/editor/slash-placement";
import { askAiContext } from "@/lib/ask-ai-context";

export async function runAskAi(editor: Editor, range: Range) {
  const { documentId, getPageText } = askAiContext();
  if (!documentId) return;

  const prompt = await askText({
    title: "Ask AI",
    description:
      "Powered by Google Gemini free tier. This page’s text is sent as context (server-side only).",
    placeholder: "Summarize this page in 3 bullets, or draft a project brief…",
    multiline: true,
    confirmLabel: "Ask",
  });
  if (!prompt?.trim()) return;

  editor.chain().focus().deleteRange(range).run();

  const insertRange = { from: editor.state.selection.from, to: editor.state.selection.to };
  const previousCursor = document.body.style.cursor;
  document.body.style.cursor = "wait";

  try {
    const response = await fetch("/api/ai/ask", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        documentId,
        prompt: prompt.trim(),
        context: getPageText?.() ?? "",
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      text?: string;
      error?: string;
    };

    if (!response.ok || !data.text) {
      const message =
        data.error ??
        (response.status === 503
          ? "Add GEMINI_API_KEY on the server (free key: aistudio.google.com/apikey)."
          : "Ask AI failed. Try again in a moment.");
      placeContent(editor, insertRange, calloutFromText("⚠️", message), false);
      return;
    }

    placeContent(editor, insertRange, calloutFromText("✨", data.text), false);
  } finally {
    document.body.style.cursor = previousCursor;
  }
}