export type TemplateNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TemplateNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
};

export type TemplateCategory = "Meetings" | "Planning" | "Library" | "Boards";

export type PageTemplate = {
  id: string;
  title: string;
  icon: string;
  description: string;
  category: TemplateCategory;
  content: TemplateNode;
};

function text(value: string, marks?: TemplateNode["marks"]): TemplateNode {
  return marks ? { type: "text", text: value, marks } : { type: "text", text: value };
}

function p(...parts: Array<string | TemplateNode>): TemplateNode {
  const content = parts.flatMap((part) => {
    if (typeof part === "string") return part.length > 0 ? [text(part)] : [];
    return [part];
  });
  return content.length > 0 ? { type: "paragraph", content } : { type: "paragraph" };
}

function h(level: number, value: string): TemplateNode {
  return { type: "heading", attrs: { level }, content: [text(value)] };
}

function bullets(items: string[]): TemplateNode {
  return {
    type: "bulletList",
    content: items.map((item) => ({ type: "listItem", content: [p(item)] })),
  };
}

function tasks(items: Array<{ text: string; checked?: boolean }>): TemplateNode {
  return {
    type: "taskList",
    content: items.map((item) => ({
      type: "taskItem",
      attrs: { checked: item.checked === true },
      content: [p(item.text)],
    })),
  };
}

function callout(emoji: string, value: string): TemplateNode {
  return { type: "callout", attrs: { emoji }, content: [p(value)] };
}

function toggle(title: string, ...body: TemplateNode[]): TemplateNode {
  return { type: "toggle", attrs: { open: true }, content: [p(title), ...body] };
}

function cell(value: string, header = false): TemplateNode {
  return { type: header ? "tableHeader" : "tableCell", content: [p(value)] };
}

function table(rows: string[][]): TemplateNode {
  return {
    type: "table",
    content: rows.map((row, index) => ({
      type: "tableRow",
      content: row.map((value) => cell(value, index === 0)),
    })),
  };
}

function doc(...content: TemplateNode[]): TemplateNode {
  return { type: "doc", content };
}

function board(columns: Array<{ title: string; cards: string[] }>): TemplateNode {
  return {
    type: "kanban",
    attrs: {
      board: JSON.stringify(
        columns.map((column, columnIndex) => ({
          id: `col-${columnIndex + 1}`,
          title: column.title,
          cards: column.cards.map((title, cardIndex) => ({
            id: `card-${columnIndex + 1}-${cardIndex + 1}`,
            title,
          })),
        })),
      ),
    },
  };
}

function icon(name: string, color: string) {
  return `icon:${name}:${color}`;
}

export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: "meeting-notes",
    title: "Meeting notes",
    icon: icon("pencil", "#3370ff"),
    category: "Meetings",
    description: "Agenda, decisions, and the follow-ups.",
    content: doc(
      h(2, "Agenda"),
      bullets(["What we came to decide", "What changed since last time", "What is blocked"]),
      h(2, "Discussion"),
      p("Write the useful parts of the conversation here."),
      callout("💡", "The decision, in one sentence."),
      h(2, "Follow-ups"),
      tasks([
        { text: "Send the notes" },
        { text: "Assign the open questions" },
      ]),
    ),
  },
  {
    id: "project-brief",
    title: "Project brief",
    icon: icon("briefcase", "#7c4dff"),
    category: "Planning",
    description: "Goal, scope, and the work still open.",
    content: doc(
      callout("🎯", "One sentence on what this project is for."),
      h(2, "Outcome"),
      p("What will be true when this is done."),
      h(2, "In scope"),
      bullets(["The work this project includes", "Who it is for"]),
      h(2, "Out of scope"),
      bullets(["What this project will not take on"]),
      h(2, "Open questions"),
      tasks([{ text: "The question that still needs an answer" }]),
    ),
  },
  {
    id: "weekly-plan",
    title: "Weekly plan",
    icon: icon("calendar", "#e07a2f"),
    category: "Planning",
    description: "The week, one day at a time.",
    content: doc(
      h(2, "This week"),
      p("The one thing that matters most."),
      toggle("Monday", tasks([{ text: "The first thing to finish" }])),
      toggle("Wednesday", tasks([{ text: "The middle check-in" }])),
      toggle("Friday", tasks([{ text: "What has to ship" }])),
      h(2, "Carry over"),
      tasks([{ text: "Anything that slipped from last week" }]),
    ),
  },
  {
    id: "reading-list",
    title: "Reading list",
    icon: icon("bookmark", "#1f9d55"),
    category: "Library",
    description: "Books and articles, with a status for each.",
    content: doc(
      p("Keep the list short enough that you will actually come back to it."),
      table([
        ["Title", "Status", "Why it is here"],
        ["", "To read", ""],
        ["", "Reading", ""],
        ["", "Done", ""],
      ]),
      h(2, "Notes"),
      p("What you want to remember."),
    ),
  },
  {
    id: "decision-log",
    title: "Decision log",
    icon: icon("compass", "#0f7b8a"),
    category: "Meetings",
    description: "The choice, why it was made, and what it replaces.",
    content: doc(
      callout("📌", "Record the decision when it is made, not after the reasons have faded."),
      toggle(
        "The decision",
        p("What we chose."),
        p("What we considered and set aside."),
      ),
      toggle("Why", p("The constraint that made this the right call.")),
      h(2, "Still open"),
      tasks([{ text: "A choice that is not made yet" }]),
    ),
  },
  {
    id: "launch-checklist",
    title: "Launch checklist",
    icon: icon("rocket", "#d14343"),
    category: "Planning",
    description: "What has to be true before this ships.",
    content: doc(
      callout("✅", "Ship when every remaining item is either done or explicitly deferred."),
      h(2, "Ready"),
      tasks([
        { text: "The page says what this is", checked: true },
        { text: "Someone besides the author has read it" },
      ]),
      h(2, "Still to do"),
      tasks([
        { text: "Check the empty states" },
        { text: "Write the rollback note" },
      ]),
      h(2, "If it goes wrong"),
      bullets(["Who to tell", "How to turn it off"]),
    ),
  },
  {
    id: "sprint-board",
    title: "Sprint board",
    icon: icon("layers", "#3370ff"),
    category: "Boards",
    description: "The work for this sprint, from backlog to done.",
    content: doc(
      p("Move a card when the work actually changes hands."),
      board([
        { title: "Backlog", cards: ["Write the spec", "Review the design"] },
        { title: "This week", cards: ["Build the main flow"] },
        { title: "In review", cards: ["Check the empty states"] },
        { title: "Done", cards: ["Agree the goal"] },
      ]),
    ),
  },
  {
    id: "publishing-board",
    title: "Publishing board",
    icon: icon("pen-line", "#7c4dff"),
    category: "Boards",
    description: "An idea, a draft, an edit, then it ships.",
    content: doc(
      p("One card is one piece. Keep the title specific enough to find it later."),
      board([
        { title: "Ideas", cards: ["A post worth writing"] },
        { title: "Drafting", cards: ["The outline"] },
        { title: "Editing", cards: ["A second read"] },
        { title: "Published", cards: ["Last issue"] },
      ]),
    ),
  },
  {
    id: "bug-board",
    title: "Bug board",
    icon: icon("bug", "#d14343"),
    category: "Boards",
    description: "From a report to a fix that someone has checked.",
    content: doc(
      p("A bug stays on the board until it has been seen working."),
      board([
        { title: "Reported", cards: ["Something is broken"] },
        { title: "Reproducing", cards: ["Steps to see it again"] },
        { title: "Fixing", cards: ["The change"] },
        { title: "Verified", cards: ["Checked in the app"] },
      ]),
    ),
  },
];

export function pageTemplate(id: string) {
  return PAGE_TEMPLATES.find((template) => template.id === id) ?? null;
}
