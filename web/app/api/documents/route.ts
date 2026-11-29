import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDb } from "@/db";
import { documents, yjsDocumentState } from "@/db/schema";
import { claimDocumentInvites } from "@/lib/page-mail";
import {
  invalidateDocumentList,
  listDocumentsForUser,
} from "@/lib/permissions";
import { mapSidebarDocs } from "@/lib/sidebar-docs";
import { pageTemplate } from "@/lib/templates";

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
  const database = requireDb();
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    template?: string;
  } | null;
  const id = body?.id && DOCUMENT_ID.test(body.id) ? body.id : undefined;
  const template = typeof body?.template === "string" ? pageTemplate(body.template) : null;
  if (body?.template && !template) {
    return NextResponse.json({ error: "Unknown template" }, { status: 400 });
  }
  let state: string;
  try {
    if (template) {
      const { cachedTemplateState } = await import("@/lib/template-state");
      state = cachedTemplateState(template.id) ?? "";
    } else {
      state = Buffer.from(new Uint8Array(0)).toString("base64");
    }
  } catch (error) {
    console.error("Could not build the template", error);
    return NextResponse.json({ error: "Could not create that template" }, { status: 500 });
  }
  if (template && !state) {
    return NextResponse.json({ error: "Unknown template" }, { status: 400 });
  }

  const [doc] = await database
    .insert(documents)
    .values({
      ...(id ? { id } : {}),
      ownerId: session.user.id,
      title: template?.title ?? "New page",
      icon: template?.icon ?? null,
    })
    .returning();

  await database.insert(yjsDocumentState).values({
    documentId: doc.id,
    state,
  });

  invalidateDocumentList(session.user.id);
  return NextResponse.json(doc, { status: 201 });
}