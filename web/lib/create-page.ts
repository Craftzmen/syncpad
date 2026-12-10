import { requireDb } from "@/db";
import { documents, yjsDocumentState } from "@/db/schema";
import { invalidateDocumentList } from "@/lib/permissions";
import { pageTemplate } from "@/lib/templates";

export class PageCreateError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function createWorkspacePage(options: {
  userId: string;
  id?: string;
  title?: string;
  templateId?: string | null;
}) {
  const templateId = options.templateId?.trim() || null;
  const template = templateId && templateId !== "blank" ? pageTemplate(templateId) : null;
  if (templateId && templateId !== "blank" && !template) {
    throw new PageCreateError("Unknown template", 400);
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
    throw new PageCreateError("Could not create that page", 500);
  }
  if (template && !state) {
    throw new PageCreateError("Unknown template", 400);
  }

  const title = cleanTitle(options.title) || template?.title || "New page";
  const database = requireDb();
  const [doc] = await database
    .insert(documents)
    .values({
      ...(options.id ? { id: options.id } : {}),
      ownerId: options.userId,
      title,
      icon: template?.icon ?? null,
    })
    .returning();

  await database.insert(yjsDocumentState).values({
    documentId: doc.id,
    state,
  });

  invalidateDocumentList(options.userId);
  return doc;
}

function cleanTitle(value?: string) {
  return value?.replace(/\s+/g, " ").trim().slice(0, 80) ?? "";
}
