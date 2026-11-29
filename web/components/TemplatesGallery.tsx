"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";

import { KANBAN_TONE_STYLE, columnTone, parseBoard } from "@/lib/kanban";
import { PAGE_ICON_MAP, parsePageIcon } from "@/lib/page-icons";
import { PAGE_TEMPLATES, type PageTemplate, type TemplateNode } from "@/lib/templates";
import { useCreateDoc } from "@/components/WorkspaceShell";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Meetings", "Planning", "Library", "Boards"] as const;

type PreviewKind = "title" | "text" | "bullet" | "check" | "callout" | "toggle" | "table" | "board";

function previewRows(content: TemplateNode): PreviewKind[] {
  const rows: PreviewKind[] = [];
  for (const node of content.content ?? []) {
    if (rows.length >= 6) break;
    if (node.type === "heading") rows.push("title");
    else if (node.type === "paragraph") rows.push("text");
    else if (node.type === "bulletList") rows.push("bullet");
    else if (node.type === "taskList") rows.push("check");
    else if (node.type === "callout") rows.push("callout");
    else if (node.type === "toggle") rows.push("toggle");
    else if (node.type === "table") rows.push("table");
    else if (node.type === "kanban") rows.push("board");
  }
  return rows;
}

function plainText(node: TemplateNode): string {
  if (node.text) return node.text;
  return (node.content ?? []).map(plainText).join("");
}

function TemplateDocument({ content }: { content: TemplateNode }) {
  return (
    <div className="space-y-3 text-[15px] leading-6 text-[#37352f]">
      {(content.content ?? []).map((node, index) => (
        <TemplateBlock key={index} node={node} />
      ))}
    </div>
  );
}

function TemplateBlock({ node }: { node: TemplateNode }) {
  if (node.type === "heading") {
    const level = Number(node.attrs?.level ?? 2);
    return (
      <p className={cn("font-semibold tracking-[-0.02em]", level <= 2 ? "pt-2 text-[20px]" : "text-[16px]")}>
        {plainText(node)}
      </p>
    );
  }
  if (node.type === "paragraph") {
    const value = plainText(node);
    return value ? <p>{value}</p> : <p className="h-4" />;
  }
  if (node.type === "bulletList") {
    return (
      <ul className="space-y-1 pl-1">
        {(node.content ?? []).map((item, index) => (
          <li key={index} className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#37352f]/45" />
            <span>{plainText(item)}</span>
          </li>
        ))}
      </ul>
    );
  }
  if (node.type === "taskList") {
    return (
      <ul className="space-y-1.5">
        {(node.content ?? []).map((item, index) => (
          <li key={index} className="flex items-start gap-2">
            <span
              className={cn(
                "mt-1 size-4 shrink-0 rounded-[4px] border border-[#37352f]/25",
                item.attrs?.checked === true && "border-[#3370ff] bg-[#3370ff]",
              )}
            />
            <span className={item.attrs?.checked === true ? "text-[#37352f]/45 line-through" : undefined}>
              {plainText(item)}
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if (node.type === "callout") {
    return (
      <div className="rounded-lg bg-[#f7f6f3] px-3 py-2.5 text-[14px]">{plainText(node)}</div>
    );
  }
  if (node.type === "toggle") {
    const [summary, ...rest] = node.content ?? [];
    return (
      <div>
        <p className="flex items-center gap-1 font-medium">
          <ChevronRight className="size-4 rotate-90 text-[#37352f]/45" />
          {summary ? plainText(summary) : ""}
        </p>
        <div className="mt-1 space-y-2 pl-5">
          {rest.map((child, index) => (
            <TemplateBlock key={index} node={child} />
          ))}
        </div>
      </div>
    );
  }
  if (node.type === "kanban") {
    const columns = parseBoard(node.attrs?.board);
    return (
      <div className="flex gap-2 overflow-x-auto pb-1">
        {columns.map((column, index) => {
          const tone = KANBAN_TONE_STYLE[columnTone(column, index)];
          return (
          <div key={column.id} className={cn("w-[148px] shrink-0 rounded-lg p-2", tone.column)}>
            <p className="flex items-center gap-1.5 px-1 text-[12px] font-semibold">
              <span className={cn("size-2 rounded-full", tone.dot)} />
              {column.title}
            </p>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {column.cards.map((card) => (
                <p key={card.id} className="rounded-md bg-white px-2 py-1.5 text-[12px] leading-4 shadow-sm">
                  {card.title}
                </p>
              ))}
            </div>
          </div>
          );
        })}
      </div>
    );
  }
  if (node.type === "table") {
    return (
      <div className="overflow-hidden rounded-lg border border-black/[0.08]">
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            {(node.content ?? []).map((row, rowIndex) => (
              <tr key={rowIndex}>
                {(row.content ?? []).map((cell, cellIndex) => {
                  const header = cell.type === "tableHeader";
                  const Tag = header ? "th" : "td";
                  return (
                    <Tag
                      key={cellIndex}
                      className={cn(
                        "border border-black/[0.06] px-2.5 py-1.5 text-left font-normal",
                        header && "bg-[#f7f6f3] font-medium",
                      )}
                    >
                      {plainText(cell) || " "}
                    </Tag>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return null;
}

function TemplateMark({ value, large = false }: { value: string; large?: boolean }) {
  const parsed = parsePageIcon(value);
  if (!parsed || parsed.kind !== "icon") return null;
  const Icon = PAGE_ICON_MAP[parsed.name];
  if (!Icon) return null;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg",
        large ? "size-11 rounded-xl" : "size-7",
      )}
      style={{ backgroundColor: parsed.color }}
    >
      <Icon className={large ? "size-5 text-white" : "size-3.5 text-white"} strokeWidth={2.25} aria-hidden />
    </span>
  );
}

function PreviewLine({ kind }: { kind: PreviewKind }) {
  if (kind === "title") {
    return <span className="block h-2 w-2/5 rounded-full bg-[#37352f]/75" />;
  }
  if (kind === "bullet") {
    return (
      <span className="flex items-center gap-2">
        <span className="size-1.5 shrink-0 rounded-full bg-[#37352f]/35" />
        <span className="block h-1.5 w-3/5 rounded-full bg-[#37352f]/12" />
      </span>
    );
  }
  if (kind === "check") {
    return (
      <span className="flex items-center gap-2">
        <span className="size-3 shrink-0 rounded-[3px] border border-[#37352f]/25" />
        <span className="block h-1.5 w-1/2 rounded-full bg-[#37352f]/12" />
      </span>
    );
  }
  if (kind === "callout") {
    return <span className="block h-6 rounded-md bg-[#f4f3f0]" />;
  }
  if (kind === "toggle") {
    return (
      <span className="flex items-center gap-1.5">
        <ChevronRight className="size-3 text-[#37352f]/40" strokeWidth={2.5} />
        <span className="block h-1.5 w-2/5 rounded-full bg-[#37352f]/15" />
      </span>
    );
  }
  if (kind === "board") {
    return (
      <span className="grid grid-cols-3 gap-1">
        <span className="h-8 rounded-sm bg-[#f4f3f0]" />
        <span className="h-8 rounded-sm bg-[#f4f3f0]" />
        <span className="h-8 rounded-sm bg-[#f4f3f0]" />
      </span>
    );
  }
  if (kind === "table") {
    return (
      <span className="grid grid-cols-3 gap-1">
        <span className="h-4 rounded-sm bg-[#f4f3f0]" />
        <span className="h-4 rounded-sm bg-[#f4f3f0]" />
        <span className="h-4 rounded-sm bg-[#f4f3f0]" />
      </span>
    );
  }
  return <span className="block h-1.5 w-4/5 rounded-full bg-[#37352f]/10" />;
}

export function TemplatesGallery() {
  const createDoc = useCreateDoc();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [selected, setSelected] = useState<PageTemplate | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const templates =
    category === "All"
      ? PAGE_TEMPLATES
      : PAGE_TEMPLATES.filter((template) => template.category === category);

  async function useTemplate() {
    if (!selected || pending) return;
    setPending(true);
    try {
      await createDoc(selected.id);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 bg-white text-[#37352f]">
      <aside className="hidden w-52 shrink-0 flex-col border-r border-black/[0.06] px-3 py-8 md:flex">
        <p className="px-2.5 pb-2 text-[12px] font-medium tracking-wide text-[#37352f]/45 uppercase">
          Categories
        </p>
        <div className="flex flex-col gap-0.5">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                "flex h-8 items-center rounded-md px-2.5 text-left text-[14px]",
                category === item
                  ? "bg-[#f1f1ef] font-medium"
                  : "text-[#37352f]/75 hover:bg-black/[0.04]",
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </aside>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-10 sm:py-12">
          <h1 className="text-[32px] leading-none font-bold tracking-[-0.03em]">Templates</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-[#37352f]/60">
            Start from a page that already has a shape. Everything in it can be edited.
          </p>

          <div className="mt-6 flex gap-2 overflow-x-auto md:hidden">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  "h-8 shrink-0 rounded-full px-3 text-[13px]",
                  category === item
                    ? "bg-[#37352f] text-white"
                    : "bg-[#f1f1ef] text-[#37352f]/75",
                )}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map((template) => {
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => {
                    setSelected(template);
                    setOpen(true);
                  }}
                  className="group text-left"
                >
                  <span className="relative block overflow-hidden rounded-xl border border-black/[0.08] bg-[#f7f6f3] p-3 transition group-hover:border-black/20 group-hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
                    <span className="flex h-[168px] flex-col gap-2.5 rounded-lg bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                      <span className="flex items-center gap-2">
                        <TemplateMark value={template.icon} />
                        <span className="text-[13px] leading-4 font-semibold">{template.title}</span>
                      </span>
                      <span className="flex flex-col gap-2 pt-1">
                        {previewRows(template.content).map((kind, index) => (
                          <PreviewLine key={`${template.id}-${kind}-${index}`} kind={kind} />
                        ))}
                      </span>
                    </span>
                    <span className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-end opacity-0 transition group-hover:opacity-100">
                      <span className="rounded-md bg-[#37352f] px-2.5 py-1 text-[12px] font-medium text-white shadow-sm">
                        Preview
                      </span>
                    </span>
                  </span>
                  <span className="block px-1 pt-3 text-[14px] font-medium">{template.title}</span>
                  <span className="block px-1 pt-0.5 text-[13px] leading-5 text-[#37352f]/55">
                    {template.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!pending) setOpen(next);
        }}
      >
        <DialogContent className="flex max-h-[min(760px,calc(100vh-3rem))] w-[min(760px,calc(100vw-2rem))] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-none">
          {selected ? (
            <>
              <div className="flex items-start gap-3 border-b border-black/[0.06] px-6 py-5 pr-14">
                <TemplateMark value={selected.icon} large />
                <div className="min-w-0">
                  <DialogTitle className="text-[18px] font-semibold tracking-[-0.02em] text-[#37352f]">
                    {selected.title}
                  </DialogTitle>
                  <DialogDescription className="mt-1 text-[13px] leading-5 text-[#37352f]/60">
                    {selected.description}
                  </DialogDescription>
                  <p className="mt-2 text-[12px] font-medium text-[#37352f]/45">{selected.category}</p>
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f6f3] px-6 py-6">
                <div className="mx-auto max-w-[640px] rounded-xl bg-white px-8 py-8 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_rgba(0,0,0,0.04)]">
                  <div className="mb-6 flex items-center gap-3">
                    <TemplateMark value={selected.icon} large />
                    <h2 className="text-[28px] leading-none font-bold tracking-[-0.03em]">{selected.title}</h2>
                  </div>
                  <TemplateDocument content={selected.content} />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-black/[0.06] px-6 py-3">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setOpen(false)}
                  className="h-9 rounded-lg px-3 text-[14px] text-[#37352f]/70 hover:bg-black/[0.04] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void useTemplate()}
                  className="h-9 rounded-lg bg-[#37352f] px-3.5 text-[14px] font-medium text-white hover:bg-[#2c2a26] disabled:opacity-60"
                >
                  {pending ? "Creating…" : "Use this template"}
                </button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
