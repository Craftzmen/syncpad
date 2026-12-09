import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { generateWithGemini } from "@/lib/gemini";
import { getDocumentRole } from "@/lib/permissions";

const MAX_CONTEXT_CHARS = 14_000;
const MAX_PROMPT_CHARS = 4_000;

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { documentId?: string; prompt?: string; context?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const documentId = body.documentId?.trim();
  const prompt = body.prompt?.trim();
  if (!documentId || !prompt) {
    return NextResponse.json({ error: "documentId and prompt are required" }, { status: 400 });
  }
  if (prompt.length > MAX_PROMPT_CHARS) {
    return NextResponse.json({ error: "Prompt is too long" }, { status: 400 });
  }

  const role = await getDocumentRole(session.user.id, documentId);
  if (role !== "edit") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const context = (body.context ?? "").slice(0, MAX_CONTEXT_CHARS);

  const result = await generateWithGemini({
    system:
      "You are SyncPad's writing assistant inside a collaborative document editor. " +
      "Follow the user's instructions precisely. Output only the content they asked for—no preamble, " +
      "no 'Sure!', no markdown code fences unless they asked for code.",
    user: context
      ? `Document text (for context):\n---\n${context}\n---\n\nTask:\n${prompt}`
      : prompt,
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ text: result.text });
}