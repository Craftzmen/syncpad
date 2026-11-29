export type KanbanPriority = "" | "low" | "medium" | "high";

export type KanbanCard = {
  id: string;
  title: string;
  description: string;
  priority: KanbanPriority;
  due: string;
  assignee: string;
  labels: string[];
};

export const KANBAN_TONES = ["gray", "blue", "green", "yellow", "orange", "purple", "red"] as const;

export type KanbanTone = (typeof KANBAN_TONES)[number];

export type KanbanColumn = {
  id: string;
  title: string;
  tone: KanbanTone;
  cards: KanbanCard[];
};

export const KANBAN_TONE_STYLE: Record<KanbanTone, { dot: string; column: string; add: string }> = {
  gray: { dot: "bg-[#9b9a97]", column: "bg-[#f1f1ef]", add: "text-[#6b6a67] hover:bg-[#e7e6e4]" },
  blue: { dot: "bg-[#337ea9]", column: "bg-[#e7f3f8]", add: "text-[#337ea9] hover:bg-[#d3e5ef]" },
  green: { dot: "bg-[#448361]", column: "bg-[#edf3ec]", add: "text-[#448361] hover:bg-[#dbeddb]" },
  yellow: { dot: "bg-[#cb912f]", column: "bg-[#fbf3db]", add: "text-[#a37a24] hover:bg-[#f3e6bc]" },
  orange: { dot: "bg-[#d9730d]", column: "bg-[#faece3]", add: "text-[#d9730d] hover:bg-[#f5dfcc]" },
  purple: { dot: "bg-[#9065b0]", column: "bg-[#f6f3f8]", add: "text-[#9065b0] hover:bg-[#e9e0ef]" },
  red: { dot: "bg-[#d44c47]", column: "bg-[#fdebec]", add: "text-[#d44c47] hover:bg-[#f8d6d4]" },
};

export function defaultBoard(): KanbanColumn[] {
  return [
    { id: "todo", title: "To do", tone: "gray", cards: [] },
    { id: "doing", title: "In progress", tone: "blue", cards: [] },
    { id: "done", title: "Done", tone: "green", cards: [] },
  ];
}

export function columnTone(column: Pick<KanbanColumn, "id" | "title" | "tone">, index = 0): KanbanTone {
  if (KANBAN_TONES.includes(column.tone)) return column.tone;
  return inferTone(column.id, column.title, index);
}

export function nextColumnTone(columns: KanbanColumn[]): KanbanTone {
  const used = new Set(columns.map((column, index) => columnTone(column, index)));
  return KANBAN_TONES.find((tone) => !used.has(tone)) ?? "gray";
}

function inferTone(id: string, title: string, index: number): KanbanTone {
  const key = `${id} ${title}`.toLowerCase();
  if (/done|verified|published|complete|shipped/.test(key)) return "green";
  if (/review|edit/.test(key)) return "purple";
  if (/progress|doing|draft|week/.test(key)) return "blue";
  if (/reproduc/.test(key)) return "orange";
  if (/bug|fix|report|block/.test(key)) return "red";
  if (/idea|backlog|later|todo|to do|not started/.test(key)) return "gray";
  return KANBAN_TONES[index % KANBAN_TONES.length] ?? "gray";
}

export function defaultBoardJson() {
  return JSON.stringify(defaultBoard());
}

export function parseBoard(value: unknown): KanbanColumn[] {
  let raw: unknown = value;
  if (typeof value === "string") {
    if (!value.trim()) return defaultBoard();
    try {
      raw = JSON.parse(value);
    } catch {
      return defaultBoard();
    }
  }
  if (!Array.isArray(raw)) return defaultBoard();
  const columns = raw.flatMap((column, index) => {
    const next = normalizeColumn(column, index);
    return next ? [next] : [];
  });
  return columns.length > 0 ? columns : defaultBoard();
}

function normalizeColumn(value: unknown, index: number): KanbanColumn | null {
  if (!value || typeof value !== "object") return null;
  const column = value as Record<string, unknown>;
  const title = typeof column.title === "string" ? column.title : "Untitled";
  const id = typeof column.id === "string" && column.id ? column.id : `column-${index + 1}`;
  const stored = column.tone;
  const tone = typeof stored === "string" && KANBAN_TONES.includes(stored as KanbanTone)
    ? (stored as KanbanTone)
    : inferTone(id, title, index);
  const cards = Array.isArray(column.cards)
    ? column.cards.flatMap((card, cardIndex) => {
        const next = normalizeCard(card, index, cardIndex);
        return next ? [next] : [];
      })
    : [];
  return { id, title, tone, cards };
}

function normalizeCard(value: unknown, columnIndex: number, cardIndex: number): KanbanCard | null {
  if (!value || typeof value !== "object") return null;
  const card = value as Record<string, unknown>;
  const title = typeof card.title === "string" ? card.title : "";
  const id =
    typeof card.id === "string" && card.id ? card.id : `card-${columnIndex + 1}-${cardIndex + 1}`;
  const priority = card.priority;
  return {
    id,
    title,
    description: typeof card.description === "string" ? card.description : "",
    priority: priority === "low" || priority === "medium" || priority === "high" ? priority : "",
    due: typeof card.due === "string" ? card.due : "",
    assignee: typeof card.assignee === "string" ? card.assignee : "",
    labels: Array.isArray(card.labels)
      ? card.labels.flatMap((label) => (typeof label === "string" && label.trim() ? [label.trim()] : []))
      : [],
  };
}

export function moveCard(
  columns: KanbanColumn[],
  cardId: string,
  toColumnId: string,
  beforeCardId?: string,
): KanbanColumn[] {
  let moving: KanbanCard | null = null;
  const stripped = columns.map((column) => ({
    ...column,
    cards: column.cards.filter((card) => {
      if (card.id !== cardId) return true;
      moving = card;
      return false;
    }),
  }));
  if (!moving) return columns;
  const card = moving;
  return stripped.map((column) => {
    if (column.id !== toColumnId) return column;
    if (!beforeCardId || beforeCardId === cardId) return { ...column, cards: [...column.cards, card] };
    const index = column.cards.findIndex((item) => item.id === beforeCardId);
    if (index < 0) return { ...column, cards: [...column.cards, card] };
    const cards = column.cards.slice();
    cards.splice(index, 0, card);
    return { ...column, cards };
  });
}
