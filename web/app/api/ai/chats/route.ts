import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDb } from "@/db";
import { aiChats } from "@/db/schema";
import { isMissingSchemaError, SCHEMA_MIGRATION_HINT } from "@/lib/db-errors";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const database = requireDb();
    const rows = await database
      .select({
        id: aiChats.id,
        title: aiChats.title,
        documentId: aiChats.documentId,
        updatedAt: aiChats.updatedAt,
        createdAt: aiChats.createdAt,
      })
      .from(aiChats)
      .where(eq(aiChats.userId, session.user.id))
      .orderBy(desc(aiChats.updatedAt));
    return NextResponse.json({ chats: rows });
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return NextResponse.json({ error: SCHEMA_MIGRATION_HINT }, { status: 503 });
    }
    throw error;
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as {
    title?: string;
    documentId?: string;
  };
  try {
    const database = requireDb();
    const [chat] = await database
      .insert(aiChats)
      .values({
        userId: session.user.id,
        title: body.title?.trim() || "New chat",
        documentId: body.documentId ?? null,
      })
      .returning({
        id: aiChats.id,
        title: aiChats.title,
        documentId: aiChats.documentId,
        updatedAt: aiChats.updatedAt,
        createdAt: aiChats.createdAt,
      });
    return NextResponse.json({ chat });
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return NextResponse.json({ error: SCHEMA_MIGRATION_HINT }, { status: 503 });
    }
    throw error;
  }
}