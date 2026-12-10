import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { claimDocumentInvites } from "@/lib/page-mail";
import { listDocumentsForUser } from "@/lib/permissions";
import { mapSidebarDocs } from "@/lib/sidebar-docs";
import { createWorkspacePage, PageCreateError } from "@/lib/create-page";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await claimDocumentInvites(session.user.id);
  const docs = await listDocumentsForUser(session.user.id, { fresh: true });
  return NextResponse.json(mapSidebarDocs(docs));
}

const DOCUMENT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    template?: string;
  } | null;
  const id = body?.id && DOCUMENT_ID.test(body.id) ? body.id : undefined;
  try {
    const doc = await createWorkspacePage({
      userId: session.user.id,
      id,
      templateId: typeof body?.template === "string" ? body.template : null,
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (error) {
    if (error instanceof PageCreateError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}