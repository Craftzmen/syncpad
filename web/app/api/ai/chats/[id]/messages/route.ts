import { and, asc, eq } from "drizzle-orm";

import { auth } from "@/auth";
import { requireDb } from "@/db";
import { aiChats, aiMessages } from "@/db/schema";
import type { ChatAttachmentPayload } from "@/lib/ai-attachments";
import { isMissingSchemaError, SCHEMA_MIGRATION_HINT } from "@/lib/db-errors";
import { createPageFromTool, createPageTool } from "@/lib/ai-page-actions";
import { PageCreateError } from "@/lib/create-page";
import { streamChatWithGemini, type ChatTurn } from "@/lib/gemini-chat";
import { getDocumentRole } from "@/lib/permissions";

type Params = { params: Promise<{ id: string }> };

const HISTORY_LIMIT = 24;

type Body = {
  content?: string;
  documentId?: string;
  attachments?: ChatAttachmentPayload[];
};

export async function POST(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  const { id: chatId } = await params;
  const body = (await request.json().catch(() => ({}))) as Body;
  const content = body.content?.trim() ?? "";
  const attachments = body.attachments ?? [];

  if (!content && attachments.length === 0) {
    return new Response(JSON.stringify({ error: "content or attachments required" }), {
      status: 400,
    });
  }

  try {
    const database = requireDb();
    const [chat] = await database
      .select()
      .from(aiChats)
      .where(and(eq(aiChats.id, chatId), eq(aiChats.userId, session.user.id)))
      .limit(1);
    if (!chat) {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
    }

    const documentId = body.documentId ?? chat.documentId ?? undefined;
    if (documentId) {
      const role = await getDocumentRole(session.user.id, documentId);
      if (!role) {
        return new Response(JSON.stringify({ error: "Forbidden document" }), { status: 403 });
      }
    }

    const attachmentsJson = attachments.length > 0 ? JSON.stringify(attachments) : null;

    await database.insert(aiMessages).values({
      chatId,
      role: "user",
      content: content || "Attached file(s)",
      attachments: attachmentsJson,
    });

    const prior = await database
      .select({
        role: aiMessages.role,
        content: aiMessages.content,
        attachments: aiMessages.attachments,
      })
      .from(aiMessages)
      .where(eq(aiMessages.chatId, chatId))
      .orderBy(asc(aiMessages.createdAt));

    const history: ChatTurn[] = prior.slice(-HISTORY_LIMIT).map((row) => ({
      role: row.role,
      content: row.content,
      attachments: row.attachments
        ? (JSON.parse(row.attachments) as ChatAttachmentPayload[])
        : undefined,
    }));

    const titleFromFirst =
      chat.title === "New chat"
        ? (content || attachments[0]?.name || "New chat").slice(0, 48) +
          ((content || attachments[0]?.name || "").length > 48 ? "…" : "")
        : chat.title;

    await database
      .update(aiChats)
      .set({
        title: titleFromFirst,
        updatedAt: new Date(),
        documentId: documentId ?? chat.documentId,
      })
      .where(eq(aiChats.id, chatId));

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (data: object) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        };
        try {
          let full = "";
          const created: Array<{ title: string; href: string }> = [];
          const seen = new Set<string>();
          for await (const part of streamChatWithGemini({
            system:
              "You are SyncPad AI, a helpful assistant in a workspace app. " +
              "Write every reply in GitHub-flavored Markdown so the chat can render it. " +
              "Use headings, bold, italics, lists, links, and quotes when they help. " +
              "Use Markdown tables for comparisons, schedules, and structured data. " +
              "Use fenced code blocks with a language name. " +
              "Write math as LaTeX, inline with $...$ and display blocks with $$...$$. " +
              "For diagrams, flowcharts, sequence charts, mind maps, timelines, pie charts, and bar charts, use a ```mermaid fenced block. " +
              "Do not wrap an entire answer in one code block, and do not escape Markdown markers. " +
              "When the user shares images or PDFs, analyze them accurately. " +
              "You can create notes, checklists, and boards by calling create_page. " +
              "Call it whenever the user asks you to make, add, or start a page, note, doc, checklist, or board. " +
              "Choose the closest template and a specific title. " +
              "Do not invent a link. The app adds the real page link after the tool runs. " +
              "Do not say a page was created unless you called create_page.",
            history,
            tools: [createPageTool],
          })) {
            if (part.type === "text") {
              full += part.text;
              send({ type: "delta", text: part.text });
              continue;
            }
            if (part.type === "tool" && part.name === "create_page" && created.length < 3) {
              const key = JSON.stringify(part.args);
              if (seen.has(key)) continue;
              seen.add(key);
              try {
                const page = await createPageFromTool(session.user.id, part.args);
                created.push(page);
              } catch (error) {
                const reason =
                  error instanceof PageCreateError ? error.message : "Could not create that page";
                const line = `\n\nI couldn't create that page: ${reason}.`;
                full += line;
                send({ type: "delta", text: line });
              }
            }
          }
          if (created.length > 0) {
            const lines = created
              .map((page) => {
                const label = page.title.replace(/[\[\]]/g, "");
                return `\n\nCreated **${label}**. [Open page](${page.href})`;
              })
              .join("");
            full += lines;
            send({ type: "delta", text: lines });
          }
          const [assistantRow] = await database
            .insert(aiMessages)
            .values({
              chatId,
              role: "assistant",
              content: full.trim() || "…",
            })
            .returning({
              id: aiMessages.id,
              role: aiMessages.role,
              content: aiMessages.content,
              createdAt: aiMessages.createdAt,
            });
          send({
            type: "done",
            message: assistantRow,
            title: titleFromFirst,
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Stream failed";
          send({ type: "error", error: message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return new Response(JSON.stringify({ error: SCHEMA_MIGRATION_HINT }), { status: 503 });
    }
    throw error;
  }
}