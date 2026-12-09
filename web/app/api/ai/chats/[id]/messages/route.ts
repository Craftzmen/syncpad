import { and, asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDb } from "@/db";
import { aiChats, aiMessages } from "@/db/schema";
import { isMissingSchemaError, SCHEMA_MIGRATION_HINT } from "@/lib/db-errors";
import { generateWithGemini } from "@/lib/gemini";
import { getDocumentRole } from "@/lib/permissions";

type Params = { params: Promise<{ id: string }> };

const HISTORY_LIMIT = 24;

export async function POST(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id: chatId } = await params;
  const body = (await request.json().catch(() => ({}))) as {
    content?: string;
    documentId?: string;
  };
  const content = body.content?.trim();
  if (!content) {
    return NextResponse.json({ error: "content required" }, { status: 400 });
  }

  try {
    const database = requireDb();
    const [chat] = await database
      .select()
      .from(aiChats)
      .where(and(eq(aiChats.id, chatId), eq(aiChats.userId, session.user.id)))
      .limit(1);
    if (!chat) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const documentId = body.documentId ?? chat.documentId ?? undefined;
    if (documentId) {
      const role = await getDocumentRole(session.user.id, documentId);
      if (!role) {
        return NextResponse.json({ error: "Forbidden document" }, { status: 403 });
      }
    }

    await database.insert(aiMessages).values({
      chatId,
      role: "user",
      content,
    });

    const prior = await database
      .select({ role: aiMessages.role, content: aiMessages.content })
      .from(aiMessages)
      .where(eq(aiMessages.chatId, chatId))
      .orderBy(asc(aiMessages.createdAt));

    const history = prior.slice(-HISTORY_LIMIT);
    const transcript = history
      .map((row) => `${row.role === "user" ? "User" : "Assistant"}: ${row.content}`)
      .join("\n\n");

    const result = await generateWithGemini({
      system:
        "You are SyncPad AI, a helpful writing and research assistant in a Notion-style workspace. " +
        "Be concise and well structured. Use markdown lists when useful.",
      user: transcript,
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const [assistantRow] = await database
      .insert(aiMessages)
      .values({
        chatId,
        role: "assistant",
        content: result.text,
      })
      .returning({
        id: aiMessages.id,
        role: aiMessages.role,
        content: aiMessages.content,
        createdAt: aiMessages.createdAt,
      });

    const titleFromFirst =
      chat.title === "New chat"
        ? content.slice(0, 48) + (content.length > 48 ? "…" : "")
        : chat.title;

    await database
      .update(aiChats)
      .set({
        title: titleFromFirst,
        updatedAt: new Date(),
        documentId: documentId ?? chat.documentId,
      })
      .where(eq(aiChats.id, chatId));

    return NextResponse.json({
      message: assistantRow,
      user: { role: "user" as const, content },
    });
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return NextResponse.json({ error: SCHEMA_MIGRATION_HINT }, { status: 503 });
    }
    throw error;
  }
}