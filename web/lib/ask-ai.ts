import type { Editor, Range } from "@tiptap/core";

import { requestInlineAi } from "@/lib/inline-ai-events";

export function runAskAi(editor: Editor, range: Range) {
  requestInlineAi({ deleteRange: { from: range.from, to: range.to }, anchor: "caret" });
}