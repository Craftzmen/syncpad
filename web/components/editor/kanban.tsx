"use client";

import { mergeAttributes, Node } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { Calendar, CircleDot, Flag, Plus, Tag, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";

import { useBoardPeople, type BoardPerson } from "@/components/editor/board-people";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  KANBAN_TONE_STYLE,
  columnTone,
  moveCard,
  nextColumnTone,
  parseBoard,
  type KanbanCard,
  type KanbanColumn,
  type KanbanPriority,
} from "@/lib/kanban";
import { cn } from "@/lib/utils";

const CARD_MIME = "application/x-syncpad-card";
let draggingCard: string | null = null;

function attachDragPreview(event: DragEvent, source: HTMLElement) {
  const rect = source.getBoundingClientRect();
  const preview = source.cloneNode(true) as HTMLElement;
  preview.style.position = "fixed";
  preview.style.left = "-10000px";
  preview.style.top = "0";
  preview.style.width = `${rect.width}px`;
  preview.style.pointerEvents = "none";
  preview.style.transform = "rotate(-1.5deg)";
  preview.style.opacity = "1";
  preview.style.boxShadow =
    "0 16px 40px rgba(15, 15, 15, 0.18), 0 0 0 1px rgba(15, 15, 15, 0.08)";
  preview.classList.add("kanban-drag-preview");
  document.body.appendChild(preview);
  const offsetX = Math.min(Math.max(event.clientX - rect.left, 12), rect.width - 12);
  const offsetY = Math.min(Math.max(event.clientY - rect.top, 12), Math.max(20, rect.height - 12));
  event.dataTransfer.setDragImage(preview, offsetX, offsetY);
  const cleanup = () => {
    preview.remove();
    window.removeEventListener("dragend", cleanup);
  };
  window.addEventListener("dragend", cleanup, { once: true });
}

const PRIORITY_LABEL: Record<Exclude<KanbanPriority, "">, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const PRIORITY_DOT: Record<KanbanPriority, string> = {
  "": "bg-[#9b9a97]",
  low: "bg-[#337ea9]",
  medium: "bg-[#cb912f]",
  high: "bg-[#d44c47]",
};

function newId() {
  return crypto.randomUUID();
}

function dueLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function findCard(columns: KanbanColumn[], cardId: string) {
  for (const column of columns) {
    const card = column.cards.find((item) => item.id === cardId);
    if (card) return { column, card };
  }
  return null;
}

function KanbanView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  const editable = editor.isEditable;
  const people = useBoardPeople();
  const columns = parseBoard(node.attrs.board);
  const [overColumn, setOverColumn] = useState<string | null>(null);
  const [overCard, setOverCard] = useState<string | null>(null);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const skipClick = useRef(false);
  const open = openId ? findCard(columns, openId) : null;

  function commit(next: KanbanColumn[]) {
    updateAttributes({ board: JSON.stringify(next) });
  }

  function renameColumn(columnId: string, title: string) {
    commit(columns.map((column) => (column.id === columnId ? { ...column, title } : column)));
  }

  function patchCard(cardId: string, patch: Partial<KanbanCard>) {
    commit(
      columns.map((column) => ({
        ...column,
        cards: column.cards.map((card) => (card.id === cardId ? { ...card, ...patch } : card)),
      })),
    );
  }

  function addCard(columnId: string) {
    const id = newId();
    commit(
      columns.map((column) =>
        column.id === columnId
          ? {
              ...column,
              cards: [
                ...column.cards,
                { id, title: "", description: "", priority: "", due: "", assignee: "", labels: [] },
              ],
            }
          : column,
      ),
    );
    setOpenId(id);
  }

  function removeCard(cardId: string) {
    commit(
      columns.map((column) => ({
        ...column,
        cards: column.cards.filter((card) => card.id !== cardId),
      })),
    );
    if (openId === cardId) setOpenId(null);
  }

  function addColumn() {
    commit([...columns, { id: newId(), title: "New status", tone: nextColumnTone(columns), cards: [] }]);
  }

  function removeColumn(columnId: string) {
    if (columns.length <= 1) return;
    const removed = columns.find((column) => column.id === columnId);
    commit(columns.filter((column) => column.id !== columnId));
    if (removed?.cards.some((card) => card.id === openId)) setOpenId(null);
  }

  function readDrag(event: DragEvent) {
    const payload = event.dataTransfer.getData(CARD_MIME) || draggingCard || "";
    const separator = payload.indexOf(":");
    if (separator <= 0) return null;
    return { columnId: payload.slice(0, separator), cardId: payload.slice(separator + 1) };
  }

  function dropOnColumn(event: DragEvent, columnId: string, beforeCardId?: string) {
    if (!editable) return;
    event.preventDefault();
    event.stopPropagation();
    setOverColumn(null);
    setOverCard(null);
    const drag = readDrag(event);
    if (!drag) return;
    if (drag.cardId === beforeCardId && drag.columnId === columnId) return;
    commit(moveCard(columns, drag.cardId, columnId, beforeCardId));
  }

  return (
    <NodeViewWrapper
      className="kanban-block my-3 block max-w-full select-none"
      data-kanban=""
      contentEditable={false}
    >
      <div
        className="kanban-scroll flex max-w-full items-start gap-2.5 overflow-x-auto overflow-y-hidden py-1 select-none"
        data-kanban-ui=""
      >
        {columns.map((column, index) => {
          const tone = KANBAN_TONE_STYLE[columnTone(column, index)];
          return (
            <div
              key={column.id}
              className={cn(
                "flex w-[268px] shrink-0 flex-col rounded-xl p-1.5 transition-colors duration-150",
                tone.column,
                overColumn === column.id && draggingCard && "bg-black/[0.03]",
              )}
              onDragOver={(event) => {
                if (!editable || !draggingCard) return;
                event.preventDefault();
                setOverColumn(column.id);
              }}
              onDragLeave={(event) => {
                const next = event.relatedTarget;
                if (next instanceof Element && event.currentTarget.contains(next)) return;
                setOverColumn((current) => (current === column.id ? null : current));
                setOverCard(null);
              }}
              onDrop={(event) => dropOnColumn(event, column.id)}
            >
              <div className="group/col flex items-center gap-2 px-1.5 py-1">
                <span className={cn("size-2.5 shrink-0 rounded-full", tone.dot)} />
                {editable ? (
                  <Input
                    value={column.title}
                    aria-label="Status name"
                    onChange={(event) => renameColumn(column.id, event.target.value)}
                    className="h-7 min-w-0 flex-1 select-text border-0 bg-transparent px-0 text-[14px] font-medium shadow-none focus-visible:ring-0"
                  />
                ) : (
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{column.title}</span>
                )}
                <span className="text-[12px] text-[#37352f]/45">{column.cards.length}</span>
                {editable && columns.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remove ${column.title || "status"}`}
                    onClick={() => removeColumn(column.id)}
                    className="text-[#37352f]/0 group-hover/col:text-[#37352f]/50"
                  >
                    <X />
                  </Button>
                ) : null}
              </div>
              <div className="flex min-h-[44px] flex-col gap-1.5 px-0.5 py-1">
                {column.cards.map((card) => (
                  <div key={card.id} className="kanban-card-slot">
                    {overCard === card.id && draggingCard ? (
                      <div
                        aria-hidden
                        className="kanban-drop-slot mb-1.5 h-[3.25rem] rounded-lg border-2 border-dashed border-[#2383e2]/35 bg-[#2383e2]/[0.07]"
                      />
                    ) : null}
                    <div
                      role="button"
                      tabIndex={0}
                      data-kanban-card=""
                      draggable={editable}
                      onDragStart={(event) => {
                        if (!editable) return;
                        const target = event.currentTarget;
                        skipClick.current = true;
                        draggingCard = `${column.id}:${card.id}`;
                        setDraggingCardId(card.id);
                        event.dataTransfer.setData(CARD_MIME, draggingCard);
                        event.dataTransfer.effectAllowed = "move";
                        document.body.classList.add("kanban-drag-active");
                        document.body.style.userSelect = "none";
                        window.getSelection()?.removeAllRanges();
                        attachDragPreview(event, target);
                      }}
                      onDragEnd={() => {
                        document.body.classList.remove("kanban-drag-active");
                        document.body.style.userSelect = "";
                        draggingCard = null;
                        setDraggingCardId(null);
                        setOverColumn(null);
                        setOverCard(null);
                      }}
                      onDragOver={(event) => {
                        if (!editable || !draggingCard) return;
                        event.preventDefault();
                        event.stopPropagation();
                        setOverColumn(column.id);
                        setOverCard(card.id);
                      }}
                      onDrop={(event) => dropOnColumn(event, column.id, card.id)}
                      onClick={() => {
                        if (skipClick.current) {
                          skipClick.current = false;
                          return;
                        }
                        setOpenId(card.id);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setOpenId(card.id);
                        }
                      }}
                      className={cn(
                        "kanban-card cursor-grab rounded-lg bg-white px-3 py-2.5 text-left shadow-[0_1px_2px_rgba(15,15,15,0.05),0_0_0_1px_rgba(15,15,15,0.05)] active:cursor-grabbing",
                        "hover:shadow-[0_4px_12px_rgba(15,15,15,0.08),0_0_0_1px_rgba(15,15,15,0.06)]",
                        openId === card.id && "ring-2 ring-[#37352f]/15",
                        draggingCardId === card.id &&
                          "scale-[0.98] border border-dashed border-[#37352f]/20 opacity-40 shadow-none",
                      )}
                    >
                      <p className={cn("text-[14px] leading-5 font-medium text-[#37352f]", !card.title && "font-normal text-[#37352f]/35")}>
                        {card.title || "Untitled"}
                      </p>
                      {card.description ? (
                        <p className="mt-1 line-clamp-2 text-[12px] leading-4 text-[#37352f]/55">{card.description}</p>
                      ) : null}
                      {card.priority || card.due || card.assignee || card.labels.length > 0 ? (
                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          {card.priority ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#f7f6f3] px-1.5 py-0.5 text-[11px] text-[#37352f]/75">
                              <span className={cn("size-1.5 rounded-full", PRIORITY_DOT[card.priority])} />
                              {PRIORITY_LABEL[card.priority]}
                            </span>
                          ) : null}
                          {card.labels.slice(0, 2).map((label) => (
                            <span key={label} className="rounded-md bg-[#f7f6f3] px-1.5 py-0.5 text-[11px] text-[#37352f]/70">
                              {label}
                            </span>
                          ))}
                          {card.due ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#37352f]/55">
                              <Calendar className="size-3" />
                              {dueLabel(card.due)}
                            </span>
                          ) : null}
                          {card.assignee ? (
                            <AssigneeChip assignee={card.assignee} people={people} />
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
                {overColumn === column.id && !overCard && draggingCard ? (
                  <div
                    aria-hidden
                    className="kanban-drop-slot mt-1 h-[3.25rem] rounded-lg border-2 border-dashed border-[#2383e2]/35 bg-[#2383e2]/[0.07]"
                  />
                ) : null}
              </div>
              {editable ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => addCard(column.id)}
                  className={cn("h-8 justify-start px-2 font-medium", tone.add)}
                >
                  <Plus />
                  New card
                </Button>
              ) : null}
            </div>
          );
        })}
        {editable ? (
          <Button
            type="button"
            variant="ghost"
            onClick={addColumn}
            className="h-9 shrink-0 self-start px-2.5 text-[#37352f]/55"
          >
            <Plus />
            New status
          </Button>
        ) : null}
      </div>
      {open ? (
        <CardDrawer
          card={open.card}
          column={open.column}
          columns={columns}
          editable={editable}
          onClose={() => setOpenId(null)}
          onChange={(patch) => patchCard(open.card.id, patch)}
          onMove={(columnId) => commit(moveCard(columns, open.card.id, columnId))}
          onDelete={() => removeCard(open.card.id)}
          people={people}
        />
      ) : null}
    </NodeViewWrapper>
  );
}

function CardDrawer({
  card,
  column,
  columns,
  editable,
  onClose,
  onChange,
  onMove,
  onDelete,
  people,
}: {
  card: KanbanCard;
  column: KanbanColumn;
  columns: KanbanColumn[];
  editable: boolean;
  onClose: () => void;
  onChange: (patch: Partial<KanbanCard>) => void;
  onMove: (columnId: string) => void;
  onDelete: () => void;
  people: BoardPerson[];
}) {
  const [labelDraft, setLabelDraft] = useState("");
  const tone = KANBAN_TONE_STYLE[columnTone(column)];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function addLabel() {
    const value = labelDraft.trim();
    if (!value || card.labels.includes(value)) {
      setLabelDraft("");
      return;
    }
    onChange({ labels: [...card.labels, value] });
    setLabelDraft("");
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="top-0 right-0 left-auto flex h-full max-h-screen w-[min(440px,100vw)] max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 ring-0 data-open:slide-in-from-right-4 sm:max-w-none">
        <DialogHeader className="gap-1 border-b px-5 py-4 pr-12">
          <DialogTitle className="sr-only">{card.title || "Card"}</DialogTitle>
          <DialogDescription className="flex items-center gap-2 text-[13px]">
            <span className={cn("size-2 rounded-full", tone.dot)} />
            {column.title || "Status"}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <Input
            autoFocus
            value={card.title}
            readOnly={!editable}
            placeholder="Untitled"
            aria-label="Title"
            onChange={(event) => onChange({ title: event.target.value })}
            className="h-auto border-0 bg-transparent px-0 text-[26px] font-semibold tracking-[-0.03em] shadow-none focus-visible:ring-0 md:text-[26px]"
          />
          <div className="mt-6 flex flex-col gap-1">
            <Field icon={CircleDot} label="Status">
              <Select
                value={column.id}
                disabled={!editable}
                modal={false}
                onValueChange={(value) => {
                  if (typeof value === "string") onMove(value);
                }}
              >
                <SelectTrigger className="border-transparent bg-transparent shadow-none hover:bg-muted" aria-label="Status">
                  <SelectValue>
                    <span className={cn("size-2 rounded-full", tone.dot)} />
                    {column.title || "Status"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {columns.map((item, index) => (
                    <SelectItem key={item.id} value={item.id}>
                      <span className={cn("size-2 rounded-full", KANBAN_TONE_STYLE[columnTone(item, index)].dot)} />
                      {item.title || "Untitled"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field icon={Flag} label="Priority">
              <Select
                value={card.priority || "none"}
                disabled={!editable}
                modal={false}
                onValueChange={(value) => {
                  if (value === "none" || value === "low" || value === "medium" || value === "high") {
                    onChange({ priority: value === "none" ? "" : value });
                  }
                }}
              >
                <SelectTrigger className="border-transparent bg-transparent shadow-none hover:bg-muted" aria-label="Priority">
                  <SelectValue>
                    <span className={cn("size-2 rounded-full", PRIORITY_DOT[card.priority])} />
                    {card.priority ? PRIORITY_LABEL[card.priority] : "None"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">
                    <span className={cn("size-2 rounded-full", PRIORITY_DOT[""])} />
                    None
                  </SelectItem>
                  <SelectItem value="low">
                    <span className={cn("size-2 rounded-full", PRIORITY_DOT.low)} />
                    Low
                  </SelectItem>
                  <SelectItem value="medium">
                    <span className={cn("size-2 rounded-full", PRIORITY_DOT.medium)} />
                    Medium
                  </SelectItem>
                  <SelectItem value="high">
                    <span className={cn("size-2 rounded-full", PRIORITY_DOT.high)} />
                    High
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field icon={Calendar} label="Due">
              <Input
                type="date"
                value={card.due}
                readOnly={!editable}
                aria-label="Due date"
                onChange={(event) => onChange({ due: event.target.value })}
                className="border-transparent bg-transparent shadow-none hover:bg-muted"
              />
            </Field>
            <Field icon={UserRound} label="Assignee">
              <AssigneeSelect
                assignee={card.assignee}
                people={people}
                disabled={!editable}
                onChange={(assignee) => onChange({ assignee })}
              />
            </Field>
            <Field icon={Tag} label="Labels">
              <div className="flex min-h-8 flex-wrap items-center gap-1">
                {card.labels.map((label) => (
                  <span key={label} className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[12px]">
                    {label}
                    {editable ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Remove ${label}`}
                        onClick={() => onChange({ labels: card.labels.filter((item) => item !== label) })}
                      >
                        <X />
                      </Button>
                    ) : null}
                  </span>
                ))}
                {editable ? (
                  <Input
                    value={labelDraft}
                    placeholder="Add a label"
                    aria-label="Add a label"
                    onChange={(event) => setLabelDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addLabel();
                      }
                    }}
                    onBlur={addLabel}
                    className="h-8 min-w-[96px] flex-1 border-transparent bg-transparent shadow-none hover:bg-muted"
                  />
                ) : null}
              </div>
            </Field>
          </div>
          <Separator className="my-5" />
          <Textarea
            value={card.description}
            readOnly={!editable}
            placeholder="Add a description…"
            aria-label="Description"
            rows={8}
            onChange={(event) => onChange({ description: event.target.value })}
            className="min-h-36 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
        </div>
        {editable ? (
          <div className="border-t px-4 py-3">
            <Button type="button" variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onDelete}>
              Delete card
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function personInitial(name: string) {
  const letter = name.trim().charAt(0);
  return letter ? letter.toUpperCase() : "?";
}

function PersonMark({ person }: { person: BoardPerson }) {
  return (
    <Avatar size="sm">
      {person.image ? <AvatarImage src={person.image} alt="" /> : null}
      <AvatarFallback className="text-[10px]">{personInitial(person.name)}</AvatarFallback>
    </Avatar>
  );
}

function assigneePerson(assignee: string, people: BoardPerson[]) {
  return people.find((person) => person.id === assignee) ?? null;
}

function AssigneeChip({ assignee, people }: { assignee: string; people: BoardPerson[] }) {
  const person = assigneePerson(assignee, people);
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-[#37352f]/55">
      {person ? <PersonMark person={person} /> : <UserRound className="size-3" />}
      {person ? (person.you ? "You" : person.name) : assignee}
    </span>
  );
}

function AssigneeSelect({
  assignee,
  people,
  disabled,
  onChange,
}: {
  assignee: string;
  people: BoardPerson[];
  disabled: boolean;
  onChange: (assignee: string) => void;
}) {
  const selected = assigneePerson(assignee, people);
  const legacy = assignee && !selected ? assignee : null;
  return (
    <Select
      value={assignee || "none"}
      disabled={disabled}
      modal={false}
      onValueChange={(value) => {
        if (typeof value !== "string" || value === "none") onChange("");
        else onChange(value);
      }}
    >
      <SelectTrigger className="border-transparent bg-transparent shadow-none hover:bg-muted" aria-label="Assignee">
        <SelectValue>
          {selected ? (
            <>
              <PersonMark person={selected} />
              <span className="truncate">{selected.name}</span>
              {selected.you ? <span className="text-muted-foreground">You</span> : null}
            </>
          ) : (
            <span className={legacy ? undefined : "text-muted-foreground"}>{legacy || "Unassigned"}</span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Unassigned</SelectItem>
        {people.map((person) => (
          <SelectItem key={person.id} value={person.id}>
            <PersonMark person={person} />
            <span className="truncate">{person.name}</span>
            {person.you ? <span className="text-muted-foreground">You</span> : null}
          </SelectItem>
        ))}
        {legacy ? <SelectItem value={legacy}>{legacy}</SelectItem> : null}
      </SelectContent>
    </Select>
  );
}

function Field({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Flag;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-2">
      <span className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </span>
      {children}
    </div>
  );
}

function stopBoardEvent({ event }: { event: Event }) {
  const target = event.target;
  if (!(target instanceof Element)) return false;
  if (target.closest("[data-kanban-card], [data-kanban-ui], [data-slot='dialog-content'], [data-slot='select-content']")) return true;
  return Boolean(target.closest("textarea, select, input, button, a"));
}

export const Kanban = Node.create({
  name: "kanban",
  group: "block",
  atom: true,
  draggable: false,
  selectable: true,

  addAttributes() {
    return {
      board: {
        default: "",
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-kanban]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-kanban": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(KanbanView, {
      stopEvent: stopBoardEvent,
    });
  },
});
