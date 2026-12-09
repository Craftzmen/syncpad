import type { Editor, JSONContent, Range } from "@tiptap/core";

export function blockContent(text = ""): {
  type: "paragraph";
  content?: { type: "text"; text: string }[];
} {
  return text
    ? { type: "paragraph", content: [{ type: "text", text }] }
    : { type: "paragraph" };
}

export function placeContent(
  editor: Editor,
  range: Range,
  node: JSONContent | JSONContent[],
  block: boolean,
) {
  if (!block) {
    editor.chain().focus().insertContentAt(range, node).run();
    return;
  }
  editor.chain().focus().deleteRange(range).run();
  const { $from } = editor.state.selection;
  if ($from.parent.type.name === "paragraph" && $from.parent.textContent.length === 0) {
    editor
      .chain()
      .focus()
      .insertContentAt({ from: $from.before(), to: $from.after() }, node)
      .run();
    return;
  }
  editor.chain().focus().insertContentAt($from.after(), node).run();
}

export function calloutFromText(emoji: string, text: string): JSONContent {
  const lines = text.split("\n");
  const content =
    lines.length === 0
      ? [blockContent()]
      : lines.map((line) => blockContent(line));
  return {
    type: "callout",
    attrs: { emoji },
    content,
  };
}