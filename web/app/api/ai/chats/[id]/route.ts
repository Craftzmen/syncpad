import { and, asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDb } from "@/db";
import { aiChats, aiMessages } from "@/db/schema";
import { isMissingSchemaError, SCHEMA_MIGRATION_HINT } from "@/lib/db-errors";

type Params = { params: Promise<{ id: string }> };

async function ownedChat(userId: string, chatId: string) {
  const database = requireDb();
  const [chat] = await database
    .select()
    .from(aiChats)
    .where(and(eq(aiChats.id, chatId), eq(aiChats.userId, userId)))
    .limit(1);
  return chat ?? null;
}

export async function GET(_request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const chat = await ownedChat(session.user.id, id);
    if (!chat) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const database = requireDb();
    const messages = await database
      .select({
        id: aiMessages.id,
        role: aiMessages.role,
        content: aiMessages.content,
        createdAt: aiMessages.createdAt,
      })
      .from(aiMessages)
      .where(eq(aiMessages.chatId, id))
      .orderBy(asc(aiMessages.createdAt));
    return NextResponse.json({ chat, messages });
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return NextResponse.json({ error: SCHEMA_MIGRATION_HINT }, { status: 503 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const chat = await ownedChat(session.user.id, id);
    if (!chat) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const database = requireDb();
    await database.delete(aiChats).where(eq(aiChats.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return NextResponse.json({ error: SCHEMA_MIGRATION_HINT }, { status: 503 });
    }
    throw error;
  }
}