import type { Editor, JSONContent } from "@tiptap/core";

export function proseFromPlainText(text: string): JSONContent[] {
  const chunks = text.split(/\n{2,}/).map((chunk) => chunk.trim()).filter(Boolean);
  if (chunks.length === 0) {
    return [{ type: "paragraph" }];
  }
  return chunks.flatMap((chunk) => {
    const lines = chunk.split("\n");
    return lines.map((line) =>
      line
        ? { type: "paragraph", content: [{ type: "text", text: line }] }
        : { type: "paragraph" },
    );
  });
}

export function insertPlainAiText(
  editor: Editor,
  text: string,
  at?: { from: number; to: number },
) {
  const nodes = proseFromPlainText(text);
  const pos = at ?? editor.state.selection;
  editor.chain().focus().insertContentAt(pos, nodes).run();
}