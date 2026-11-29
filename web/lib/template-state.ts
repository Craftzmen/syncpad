import { Schema } from "@tiptap/pm/model";
import { prosemirrorJSONToYDoc } from "@tiptap/y-tiptap";
import * as Y from "yjs";

import { ensureYjsAttributes } from "@/lib/sync-editor";
import { pageTemplate, type TemplateNode } from "@/lib/templates";

const block = { group: "block" };

/**
 * A content schema with the same node names the editor stores in Yjs.
 * The route cannot import the editor's React node views, and missing
 * attributes are filled by the editor when the page opens.
 */
const templateSchema = new Schema({
  nodes: {
    doc: { content: "block+" },
    text: { group: "inline" },
    paragraph: { content: "inline*", ...block },
    heading: {
      content: "inline*",
      ...block,
      attrs: { level: { default: 1 } },
    },
    bulletList: { content: "listItem+", ...block },
    listItem: { content: "paragraph block*" },
    taskList: { content: "taskItem+", ...block },
    taskItem: {
      content: "paragraph block*",
      attrs: { checked: { default: false } },
    },
    callout: {
      content: "block+",
      ...block,
      attrs: { emoji: { default: "💡" } },
    },
    toggle: {
      content: "block+",
      ...block,
      attrs: { open: { default: true } },
    },
    kanban: {
      atom: true,
      ...block,
      attrs: { board: { default: "" } },
    },
    table: { content: "tableRow+", ...block },
    tableRow: { content: "(tableCell | tableHeader)+" },
    tableCell: { content: "block+" },
    tableHeader: { content: "block+" },
  },
});

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const size = 0x8000;
  for (let index = 0; index < bytes.length; index += size) {
    binary += String.fromCharCode(...bytes.subarray(index, index + size));
  }
  return btoa(binary);
}

const cache = new Map<string, string>();

export function templateDocumentState(content: TemplateNode) {
  ensureYjsAttributes();
  const ydoc = prosemirrorJSONToYDoc(templateSchema, content, "default");
  try {
    const fragment = ydoc.getXmlFragment("default");
    if (fragment.length === 0) throw new Error("Template produced an empty document");
    return bytesToBase64(Y.encodeStateAsUpdate(ydoc));
  } finally {
    ydoc.destroy();
  }
}

export function cachedTemplateState(id: string) {
  const existing = cache.get(id);
  if (existing) return existing;
  const template = pageTemplate(id);
  if (!template) return null;
  const state = templateDocumentState(template.content);
  cache.set(id, state);
  return state;
}
