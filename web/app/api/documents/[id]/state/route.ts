import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDb } from "@/db";
import { documents, yjsDocumentState } from "@/db/schema";
import { editorRole } from "@/lib/editor-role";
import { invalidateDocumentList } from "@/lib/permissions";
import { SNAPSHOT_CHUNK } from "@/lib/snapshot-size";
import { mergeYjsStates } from "@/lib/yjs-state";

export const maxDuration = 30;

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const session = await auth();
  const role = await editorRole(session?.user?.id ?? null, id);
  if (!role) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const database = requireDb();
  const url = new URL(_request.url);
  if (url.searchParams.has("offset")) {
    const offset = Number(url.searchParams.get("offset"));
    const size = Number(url.searchParams.get("size"));
    if (!Number.isInteger(offset) || offset < 0 || offset > 20_000_000) {
      return NextResponse.json({ error: "Invalid note" }, { status: 400 });
    }
    if (!Number.isInteger(size) || size < 1 || size > SNAPSHOT_CHUNK) {
      return NextResponse.json({ error: "Invalid note" }, { status: 400 });
    }
    const [chunk] = await database
      .select({
        chunk: sql<string>`substring(${yjsDocumentState.state}, ${offset + 1}::int, ${size}::int)`.as("chunk"),
      })
      .from(yjsDocumentState)
      .where(eq(yjsDocumentState.documentId, id))
      .limit(1);
    return NextResponse.json({ chunk: chunk?.chunk ?? "" });
  }

  const [row] = await database
    .select({
      length: sql<number>`char_length(${yjsDocumentState.state})`.mapWith(Number).as("length"),
      state: sql<string | null>`CASE WHEN char_length(${yjsDocumentState.state}) <= ${SNAPSHOT_CHUNK} THEN ${yjsDocumentState.state} ELSE NULL END`.as("state"),
    })
    .from(yjsDocumentState)
    .where(eq(yjsDocumentState.documentId, id))
    .limit(1);
  if (!row) return NextResponse.json({ state: null });
  if (row.state != null) return NextResponse.json({ state: row.state });
  return NextResponse.json({ length: Number(row.length) || 0 });
}

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;
  const session = await auth();
  const role = await editorRole(session?.user?.id ?? null, id);
  if (role !== "edit") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { state?: unknown } | null;
  const incoming = typeof body?.state === "string" ? body.state.replace(/\s/g, "") : "";
  if (!incoming || incoming.length > 12_000_000 || !/^[A-Za-z0-9+/=]+$/.test(incoming)) {
    return NextResponse.json({ error: "Invalid note" }, { status: 400 });
  }

  const database = requireDb();
  const [existing] = await database
    .select({ state: yjsDocumentState.state })
    .from(yjsDocumentState)
    .where(eq(yjsDocumentState.documentId, id))
    .limit(1);

  let state = incoming;
  try {
    state = mergeYjsStates(existing?.state ?? null, incoming);
  } catch {
    return NextResponse.json({ error: "Invalid note" }, { status: 400 });
  }

  const now = new Date();
  await database
    .insert(yjsDocumentState)
    .values({ documentId: id, state, updatedAt: now })
    .onConflictDoUpdate({
      target: yjsDocumentState.documentId,
      set: { state, updatedAt: now },
    });
  await database.update(documents).set({ updatedAt: now }).where(eq(documents.id, id));
  if (session?.user?.id) invalidateDocumentList(session.user.id);
  return NextResponse.json({ ok: true });
}
