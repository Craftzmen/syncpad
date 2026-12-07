import { SNAPSHOT_CHUNK } from "@/lib/snapshot-size";

type SnapshotHead = {
  state?: string | null;
  length?: number;
};

/** Loads the saved note. Large notes come back in pieces so the request can succeed. */
export async function fetchDocumentState(documentId: string) {
  const response = await fetch(`/api/documents/${documentId}/state`, { cache: "no-store" });
  if (!response.ok) return null;
  const body = (await response.json()) as SnapshotHead;
  if (typeof body.state === "string") return body.state;
  const length = body.length ?? 0;
  if (!length) return "";
  const count = Math.ceil(length / SNAPSHOT_CHUNK);
  const parts = await Promise.all(
    Array.from({ length: count }, (_, index) => readChunk(documentId, index, length)),
  );
  return parts.join("");
}

async function readChunk(documentId: string, index: number, total: number) {
  const offset = index * SNAPSHOT_CHUNK;
  const size = Math.min(SNAPSHOT_CHUNK, total - offset);
  const response = await fetch(
    `/api/documents/${documentId}/state?offset=${offset}&size=${size}`,
    { cache: "no-store" },
  );
  if (!response.ok) throw new Error("Could not load that note");
  const body = (await response.json()) as { chunk?: string };
  const chunk = body.chunk ?? "";
  if (chunk.length !== size) throw new Error("Could not load that note");
  return chunk;
}
