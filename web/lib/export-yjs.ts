import { yDocToProsemirrorJSON } from "@tiptap/y-tiptap";
import * as Y from "yjs";

import type { ExportNode } from "@/lib/export-page";

function bytesFromBase64(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** Turns the saved Yjs note into the same document shape the editor exports. */
export function exportDocFromYjsState(state: string): ExportNode | null {
  const trimmed = state.trim();
  if (!trimmed) return null;
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc, bytesFromBase64(trimmed));
    const json = yDocToProsemirrorJSON(doc, "default") as ExportNode;
    return json?.type === "doc" ? json : null;
  } catch (error) {
    console.error("Could not read the saved page", error);
    return null;
  } finally {
    doc.destroy();
  }
}
