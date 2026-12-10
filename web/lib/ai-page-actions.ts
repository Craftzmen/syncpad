import { createWorkspacePage, PageCreateError } from "@/lib/create-page";
import { PAGE_TEMPLATES } from "@/lib/templates";

const TEMPLATE_IDS = ["blank", ...PAGE_TEMPLATES.map((template) => template.id)];

export const createPageTool = {
  functionDeclarations: [
    {
      name: "create_page",
      description:
        "Create a page in the user's SyncPad workspace. Use this when they ask for a note, page, doc, checklist, or board. Never claim a page exists unless this tool succeeds.",
      parameters: {
        type: "OBJECT",
        properties: {
          title: {
            type: "STRING",
            description: "Short page title, using the user's own words.",
          },
          template: {
            type: "STRING",
            description:
              "blank for an empty note. meeting-notes, project-brief, weekly-plan, reading-list, decision-log, or launch-checklist for a structured note. sprint-board, publishing-board, or bug-board for a kanban board.",
            enum: TEMPLATE_IDS,
          },
        },
        required: ["title", "template"],
      },
    },
  ],
};

export async function createPageFromTool(userId: string, args: Record<string, unknown>) {
  const template = typeof args.template === "string" ? args.template : "blank";
  if (!TEMPLATE_IDS.includes(template)) {
    throw new PageCreateError("Unknown page type", 400);
  }
  const title = typeof args.title === "string" ? args.title : "";
  const doc = await createWorkspacePage({
    userId,
    title,
    templateId: template,
  });
  return {
    id: doc.id,
    title: doc.title,
    href: `/doc/${doc.id}`,
  };
}
