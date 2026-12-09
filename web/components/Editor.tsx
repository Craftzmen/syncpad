"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Editor as TiptapEditor } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import { GapCursor } from "@tiptap/pm/gapcursor";
import { NodeSelection, TextSelection, type Transaction } from "@tiptap/pm/state";
import { CellSelection } from "prosemirror-tables";
import { BubbleMenu } from "@tiptap/react/menus";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import { Mathematics } from "@tiptap/extension-mathematics";
import Placeholder from "@tiptap/extension-placeholder";
import { Table, TableRow } from "@tiptap/extension-table";
import { TaskList } from "@tiptap/extension-task-list";
import Underline from "@tiptap/extension-underline";
import { ySyncPluginKey } from "@tiptap/y-tiptap";
import StarterKit from "@tiptap/starter-kit";
import "katex/dist/katex.min.css";

import {
  Bookmark,
  Callout,
  focusToggleSummary,
  insertMermaid,
  Mermaid,
  SyncCodeBlock,
  TableOfContents,
  ToggleBlock,
} from "@/components/editor/blocks";
import { BoardPeopleProvider } from "@/components/editor/board-people";
import { Kanban } from "@/components/editor/kanban";
import { MediaDrop, NotionImage, NotionYoutube, Video } from "@/components/editor/media";
import { createSlashExtension } from "@/components/editor/slash-extension";
import { SelectionWash } from "@/components/editor/SelectionWash";
import { TableMenu } from "@/components/editor/TableMenu";
import { NotionTaskItem } from "@/components/editor/task-item";
import { NotionTableCell, NotionTableHeader } from "@/components/editor/table-nodes";
import { FormatMenu } from "@/components/editor/format-menu";
import { askText, EditorDialogs } from "@/components/editor/editor-prompt";
import { PresenceAvatars } from "@/components/PresenceAvatars";
import { SlashMenu } from "@/components/SlashMenu";
import {
  consumePendingInsert,
  deliverDocumentState,
  deliverPageExport,
  deliverPageText,
  type ExportedDoc,
  registerPageExport,
  emitEditorEmpty,
  type InsertKind,
} from "@/lib/editor-events";
import type { CollabRole } from "@/lib/collab-token";
import { EditorBodySkeleton } from "@/components/page-skeletons";
import {
  encodeDocumentState,
  hasOpenSession,
  openSession,
  refreshCollabToken,
  replaceDocumentFragment,
  type CollabSession,
} from "@/lib/collaboration";
import { fetchDocumentState } from "@/lib/document-state";
import { persistDocumentState } from "@/lib/document-save";
import { readNoteCache, writeNoteCache } from "@/lib/note-cache";
import { localChangesMissing, patchLiveBinding, pushEditorToYjs } from "@/lib/sync-editor";
import { colorFromId } from "@/lib/user-color";
import type { SlashCommandItem } from "@/components/editor/slash-extension";
import { InlineAi } from "@/components/editor/InlineAi";
import { clearAskAiContext, setAskAiContext } from "@/lib/ask-ai-context";
import { requestInlineAi } from "@/lib/inline-ai-events";

type InnerProps = {
  docId: string;
  session: CollabSession;
};

function blockBesideCaret(
  state: TiptapEditor["state"],
  dir: -1 | 1,
): { from: number; to: number } | null {
  const { selection } = state;
  if (selection instanceof GapCursor) {
    if (dir > 0) return null;
    const $pos = selection.$from;
    const index = $pos.index();
    const siblingIndex = index - 1;
    if (siblingIndex < 0) return null;
    const sibling = $pos.parent.child(siblingIndex);
    if (sibling.isTextblock) return null;
    const from = $pos.pos - sibling.nodeSize;
    return { from, to: $pos.pos };
  }
  if (selection instanceof NodeSelection && !selection.node.isTextblock) {
    return { from: selection.from, to: selection.to };
  }
  if (!(selection instanceof TextSelection) || !selection.empty) return null;
  const { $from } = selection;
  if (!$from.parent.isTextblock || $from.depth < 1) return null;
  if (dir < 0 && $from.parentOffset !== 0) return null;
  if (dir > 0 && $from.parentOffset !== $from.parent.content.size) return null;
  if (dir > 0) return null;
  const parent = $from.node($from.depth - 1);
  const index = $from.index($from.depth - 1);
  const siblingIndex = index - 1;
  if (siblingIndex < 0) return null;
  const sibling = parent.child(siblingIndex);
  if (sibling.isTextblock) return null;
  const to = $from.before();
  return { from: to - sibling.nodeSize, to };
}

function emptyLineAboveContent(state: TiptapEditor["state"]) {
  const { selection } = state;
  if (!(selection instanceof TextSelection) || !selection.empty) return null;
  const { $from } = selection;
  if (!$from.parent.isTextblock || $from.parent.content.size !== 0 || $from.depth < 1) return null;
  if ($from.index($from.depth - 1) !== 0) return null;
  if ($from.node($from.depth - 1).childCount < 2) return null;
  const from = $from.before();
  return { from, to: from + $from.parent.nodeSize };
}

function focusPageTitle(view: TiptapEditor["view"]) {
  const input = view.dom.closest("article")?.querySelector("input");
  if (!(input instanceof HTMLInputElement)) return;
  input.focus();
  const end = input.value.length;
  input.setSelectionRange(end, end);
}

function focusTitleLine(editor: TiptapEditor) {
  if (!editor.isEditable) return;
  const { doc, schema } = editor.state;
  const paragraph = schema.nodes.paragraph;
  if (!paragraph) return;
  const first = doc.firstChild;
  const canType = first?.type.name === "paragraph" || first?.type.name === "heading";
  if (canType) {
    editor.view.dispatch(
      editor.state.tr.setSelection(TextSelection.create(doc, 1)).scrollIntoView(),
    );
  } else {
    const tr = editor.state.tr.insert(0, paragraph.create());
    tr.setSelection(TextSelection.create(tr.doc, 1));
    editor.view.dispatch(tr.scrollIntoView());
  }
  const active = document.activeElement;
  if (
    (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) &&
    editor.view.dom.contains(active)
  ) {
    active.blur();
  }
  editor.view.focus();
}

function showFormatMenu({
  editor,
  view,
  state,
  from,
  to,
  element,
}: {
  editor: TiptapEditor;
  view: { hasFocus: () => boolean };
  state: { doc: { textBetween: (from: number, to: number) => string }; selection: { empty: boolean } };
  from: number;
  to: number;
  element: HTMLElement;
}) {
  const { selection } = state;
  if (selection instanceof CellSelection) return false;
  if (selection instanceof NodeSelection) {
    const name = selection.node.type.name;
    if (name === "image" || name === "video" || name === "youtube") return false;
  }
  const isEmptyText = !state.doc.textBetween(from, to).length && selection instanceof TextSelection;
  const menuHasFocus = element.contains(document.activeElement);
  const focused = view.hasFocus() || menuHasFocus;
  if (!focused || selection.empty || isEmptyText || !editor.isEditable) return false;
  return true;
}

function applyInsert(editor: TiptapEditor, kind: InsertKind) {
  const chain = editor.chain().focus("start");
  if (kind === "h1") chain.setHeading({ level: 1 }).run();
  else if (kind === "h2") chain.setHeading({ level: 2 }).run();
  else if (kind === "bullet") chain.toggleBulletList().run();
  else if (kind === "todo") chain.toggleTaskList().run();
  else if (kind === "quote") chain.toggleBlockquote().run();
  else if (kind === "divider") chain.setHorizontalRule().run();
  else if (kind === "code") chain.toggleCodeBlock({ language: "javascript" }).run();
  else if (kind === "toggle") {
    chain
      .insertContent({
        type: "toggle",
        attrs: { open: true },
        content: [{ type: "paragraph" }, { type: "paragraph" }],
      })
      .run();
    focusToggleSummary(editor);
  } else if (kind === "callout") {
    chain
      .insertContent({
        type: "callout",
        attrs: { emoji: "💡" },
        content: [{ type: "paragraph" }],
      })
      .run();
  } else if (kind === "table") {
    chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  } else if (kind === "mermaid") {
    insertMermaid(editor);
  } else if (kind === "toc") chain.insertContent({ type: "toc" }).run();
  else chain.setParagraph().run();
}

function CollabEditor({ docId, session }: InnerProps) {
  const editorRef = useRef<TiptapEditor | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [formatTick, setFormatTick] = useState(0);
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashItems, setSlashItems] = useState<SlashCommandItem[]>([]);
  const [slashPosition, setSlashPosition] = useState<{
    top: number;
    bottom: number;
    left: number;
  } | null>(null);
  const [slashQuery, setSlashQuery] = useState("");
  const [slashCommand, setSlashCommand] = useState<
    ((item: SlashCommandItem) => void) | null
  >(null);

  const role: CollabRole = session.role;
  const userName = session.name;
  const userColor = colorFromId(session.userId);

  const onSlashOpen = useCallback(
    (props: {
      clientRect?: (() => DOMRect | null) | null;
      items: SlashCommandItem[];
      query: string;
      command: (item: SlashCommandItem) => void;
    }) => {
      const rect = props.clientRect?.();
      if (rect) {
        setSlashPosition({ top: rect.top, bottom: rect.bottom, left: rect.left });
      }
      setSlashItems(props.items);
      setSlashQuery(props.query);
      setSlashCommand(() => props.command);
      setSlashOpen(true);
    },
    [],
  );

  const extensions = useMemo(() => {
    const editMath = (kind: "inline" | "block", latex: string, pos: number) => {
      const current = editorRef.current;
      if (!current) return;
      void askText({
        title: kind === "block" ? "Edit block equation" : "Edit inline equation",
        defaultValue: latex,
        multiline: true,
        preview: kind === "block" ? "block" : "inline",
        confirmLabel: "Update",
      }).then((next) => {
        if (!next) return;
        const editorNow = editorRef.current;
        if (!editorNow) return;
        if (kind === "inline") editorNow.commands.updateInlineMath({ latex: next, pos });
        else editorNow.commands.updateBlockMath({ latex: next, pos });
      });
    };

    return [
      StarterKit.configure({
        undoRedo: false,
        codeBlock: false,
        link: false,
        underline: false,
        dropcursor: {
          color: "rgba(35, 131, 226, 0.5)",
          width: 2,
        },
      }),
      SyncCodeBlock,
      TaskList,
      NotionTaskItem.configure({ nested: true }),
      Table.configure({
        resizable: true,
        cellMinWidth: 72,
        lastColumnResizable: true,
        handleWidth: 8,
      }),
      TableRow,
      NotionTableHeader,
      NotionTableCell,
      NotionImage.configure({ allowBase64: true }),
      MediaDrop,
      NotionYoutube.configure({ nocookie: true }),
      Video,
      Bookmark,
      Callout,
      ToggleBlock,
      Kanban,
      Mermaid,
      TableOfContents,
      Link.configure({ openOnClick: false, autolink: true }),
      Underline,
      Highlight,
      Mathematics.configure({
        katexOptions: { throwOnError: false },
        inlineOptions: {
          onClick: (node, pos) => editMath("inline", String(node.attrs.latex ?? ""), pos),
        },
        blockOptions: {
          onClick: (node, pos) => editMath("block", String(node.attrs.latex ?? ""), pos),
        },
      }),
      Collaboration.configure({ document: session.ydoc }),
      ...(session.provider
        ? [
            CollaborationCaret.configure({
              provider: session.provider,
              user: {
                id: session.userId,
                name: userName,
                color: userColor,
                image: session.image ?? undefined,
              },
              render: (user) => {
                const color = user.color || "#db2777";
                const cursor = document.createElement("span");
                cursor.classList.add("collaboration-carets__caret");
                cursor.style.borderColor = color;
                const label = document.createElement("div");
                label.classList.add("collaboration-carets__label");
                label.style.setProperty("background-color", color, "important");
                label.style.setProperty("color", "#fff", "important");
                const displayName = (user.name || "Someone").trim();
                label.textContent = displayName;
                label.title = displayName;
                cursor.append(label);
                return cursor;
              },
            }),
          ]
        : []),
      Placeholder.configure({
        placeholder: role === "edit" ? "Press '/' to insert blocks" : "View only",
      }),
      createSlashExtension(onSlashOpen, () => setSlashOpen(false)),
    ];
  }, [onSlashOpen, role, session.image, session.provider, session.userId, session.ydoc, userColor, userName]);

  const editor = useEditor(
    {
      immediatelyRender: true,
      editable: role === "edit",
      autofocus: role === "edit" ? "end" : false,
      extensions,
      editorProps: {
        attributes: {
          class:
            "tiptap notion-editor font-sans max-w-none focus:outline-none min-h-[8rem]",
        },
        handleKeyDown(view, event) {
          if (event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return false;
          if (event.key === " " && role === "edit") {
            const { $from } = view.state.selection;
            if (
              view.state.selection.empty &&
              $from.parent.type.name === "paragraph" &&
              $from.parent.textContent.length === 0
            ) {
              event.preventDefault();
              requestInlineAi({ anchor: "caret" });
              return true;
            }
          }
          if (event.key === "Backspace") {
            const empty = emptyLineAboveContent(view.state);
            if (empty) {
              view.dispatch(view.state.tr.delete(empty.from, empty.to));
              focusPageTitle(view);
              return true;
            }
          }
          if (event.key === "Backspace" || event.key === "Delete") {
            const range = blockBesideCaret(view.state, event.key === "Backspace" ? -1 : 1);
            if (!range) return false;
            const tr = view.state.tr.delete(range.from, range.to);
            const paragraph = view.state.schema.nodes.paragraph;
            if (tr.doc.childCount === 0 && paragraph) tr.insert(0, paragraph.create());
            const pos = Math.max(1, Math.min(range.from, tr.doc.content.size));
            try {
              tr.setSelection(TextSelection.near(tr.doc.resolve(pos)));
            } catch {
              // The block is already gone.
            }
            view.dispatch(tr.scrollIntoView());
            return true;
          }
          if (event.key !== "Enter") return false;
          const { selection, schema } = view.state;
          const paragraph = schema.nodes.paragraph;
          if (!paragraph) return false;
          const at =
            selection instanceof GapCursor
              ? selection.from
              : selection instanceof NodeSelection && !selection.node.isTextblock
                ? selection.to
                : null;
          if (at == null) return false;
          const tr = view.state.tr.insert(at, paragraph.create());
          tr.setSelection(TextSelection.create(tr.doc, at + 1));
          view.dispatch(tr.scrollIntoView());
          return true;
        },
      },
    },
    [extensions, role],
  );
  editorRef.current = editor;

  useEffect(() => {
    setFrame(frameRef.current);
  }, []);

  useEffect(() => {
    if (!session.provider) return;
    editor?.commands.updateUser({
      id: session.userId,
      name: userName,
      color: userColor,
      image: session.image ?? undefined,
    });
  }, [editor, session.image, session.provider, session.userId, userColor, userName]);

  useEffect(() => {
    if (!editor || role !== "edit") return;
    setAskAiContext(docId, () => editor.getText());
    return () => clearAskAiContext();
  }, [docId, editor, role]);

  useEffect(() => {
    if (!editor) return;
    const bump = () => setFormatTick((value) => value + 1);
    editor.on("selectionUpdate", bump);
    return () => {
      editor.off("selectionUpdate", bump);
    };
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const emit = () => emitEditorEmpty(editor.isEmpty);
    emit();
    editor.on("update", emit);
    return () => {
      editor.off("update", emit);
    };
  }, [editor]);

  useEffect(() => {
    const onState = () => {
      try {
        deliverDocumentState(encodeDocumentState(session.ydoc));
      } catch {
        deliverDocumentState(null);
      }
    };
    const onText = () => deliverPageText(editor?.getText() ?? "");
    const readExport = () => {
      if (!editor || editor.isDestroyed) return null;
      return editor.getJSON() as ExportedDoc;
    };
    const onExport = () => {
      deliverPageExport(readExport());
    };
    const unregisterExport = registerPageExport(readExport);
    const onRestore = (event: Event) => {
      if (role !== "edit") return;
      const state = (event as CustomEvent<string>).detail;
      if (!state) return;
      try {
        replaceDocumentFragment(session.ydoc, state);
      } catch (error) {
        console.error("Could not restore this version", error);
      }
    };
    window.addEventListener("syncpad:request-document-state", onState);
    window.addEventListener("syncpad:request-page-text", onText);
    window.addEventListener("syncpad:request-page-export", onExport);
    window.addEventListener("syncpad:restore-state", onRestore);
    return () => {
      unregisterExport();
      window.removeEventListener("syncpad:request-document-state", onState);
      window.removeEventListener("syncpad:request-page-text", onText);
      window.removeEventListener("syncpad:request-page-export", onExport);
      window.removeEventListener("syncpad:restore-state", onRestore);
    };
  }, [editor, role, session.ydoc]);

  useLayoutEffect(() => {
    if (!editor || role !== "edit") return;
    const provider = session.provider;
    if (provider) patchLiveBinding(editor);
    let timer = 0;
    let dirty = false;
    const flush = () => {
      if (!dirty) return;
      dirty = false;
      window.clearTimeout(timer);
      try {
        if (!editor.isDestroyed) pushEditorToYjs(editor, session.ydoc);
        persistDocumentState(docId, encodeDocumentState(session.ydoc));
      } catch (error) {
        console.error("Could not save the document", error);
      }
      if (provider?.synced) provider.forceSync();
    };
    const schedule = () => {
      dirty = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, 200);
    };
    const saveIfAhead = () => {
      if (!provider?.synced || editor.isDestroyed) return;
      if (!localChangesMissing(editor, session.ydoc)) return;
      dirty = true;
      flush();
    };
    saveIfAhead();
    provider?.on("synced", saveIfAhead);
    const onUpdate = ({ transaction }: { transaction: Transaction }) => {
      if (!transaction.docChanged) return;
      const meta = transaction.getMeta(ySyncPluginKey) as { isChangeOrigin?: boolean } | undefined;
      if (meta?.isChangeOrigin) return;
      schedule();
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    editor.on("update", onUpdate);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      flush();
      provider?.off("synced", saveIfAhead);
      editor.off("update", onUpdate);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      window.clearTimeout(timer);
    };
  }, [docId, editor, role, session]);

  useEffect(() => {
    const provider = session.provider;
    if (role !== "edit" || !provider) return;
    let stopped = false;
    let retrying = false;
    const refresh = () => refreshCollabToken(docId, session);
    const onFail = () => {
      if (stopped || retrying) return;
      retrying = true;
      void refresh()
        .then((ok) => {
          if (stopped || !ok) return;
          provider.disconnect();
          void provider.connect();
        })
        .finally(() => {
          window.setTimeout(() => {
            retrying = false;
          }, 15000);
        });
    };
    provider.on("authenticationFailed", onFail);
    const interval = window.setInterval(() => {
      void refresh();
    }, 30 * 60 * 1000);
    return () => {
      stopped = true;
      provider.off("authenticationFailed", onFail);
      window.clearInterval(interval);
    };
  }, [docId, role, session]);

  useEffect(() => {
    if (!editor || role !== "edit") return;
    const onInsert = (event: Event) => {
      consumePendingInsert();
      applyInsert(editor, (event as CustomEvent<InsertKind>).detail);
    };
    const queued = consumePendingInsert();
    if (queued) applyInsert(editor, queued);
    const onTitleEnter = () => focusTitleLine(editor);
    window.addEventListener("syncpad:insert", onInsert);
    window.addEventListener("syncpad:title-enter", onTitleEnter);
    return () => {
      window.removeEventListener("syncpad:insert", onInsert);
      window.removeEventListener("syncpad:title-enter", onTitleEnter);
    };
  }, [editor, role, session.provider]);

  return (
    <BoardPeopleProvider
      docId={docId}
      userId={session.userId}
      name={session.name}
      image={session.image ?? null}
    >
      <SlashMenu
        open={slashOpen}
        position={slashPosition}
        items={slashItems}
        query={slashQuery}
        onClose={() => setSlashOpen(false)}
        onSelect={(item) => {
          slashCommand?.(item);
          setSlashOpen(false);
        }}
      />
      {editor && role === "edit" ? (
        <InlineAi
          editor={editor}
          documentId={docId}
          getPageText={() => editor.getText()}
        />
      ) : null}
      <PresenceAvatars provider={session.provider} />
      <div className="relative w-full text-left" ref={frameRef}>
        {editor && role === "edit" ? (
          <BubbleMenu
            editor={editor}
            data-tick={formatTick}
            appendTo={() => document.body}
            options={{ strategy: "fixed", placement: "top" }}
            shouldShow={showFormatMenu}
            style={{ zIndex: 60 }}
          >
            <FormatMenu editor={editor} />
          </BubbleMenu>
        ) : null}
        {editor && role === "edit" ? <TableMenu editor={editor} frame={frame} /> : null}
        <EditorContent editor={editor} />
        {editor ? <SelectionWash editor={editor} frame={frame} /> : null}
      </div>
    </BoardPeopleProvider>
  );
}

export default function Editor({
  docId,
  token,
  role,
  userId,
  name,
  image = null,
  initialState = null,
}: {
  docId: string;
  token: string;
  role: CollabRole;
  userId: string;
  name: string;
  image?: string | null;
  initialState?: string | null;
}) {
  const [session, setSession] = useState<CollabSession | null>(null);
  const [noteReady, setNoteReady] = useState(false);

  useLayoutEffect(() => {
    let cancelled = false;
    setNoteReady(false);
    const bootstrap = { token, role, userId, name, image };
    const alreadyOpen = hasOpenSession(docId);
    const current = openSession(docId, bootstrap, initialState);
    setSession(current);
    let shown = false;
    const ready = () => {
      shown = true;
      if (!cancelled) setNoteReady(true);
    };
    if (initialState || (alreadyOpen && current.ydoc.getXmlFragment("default").length > 0)) {
      ready();
    }
    const provider = current.provider;
    if (provider) {
      if (provider.synced) ready();
      provider.on("synced", ready);
    }
    void readNoteCache(docId).then((cached) => {
      if (cancelled || !cached) return;
      openSession(docId, bootstrap, cached);
      ready();
    });
    void fetchDocumentState(docId)
      .then((state) => {
        if (cancelled) return;
        if (state) {
          openSession(docId, bootstrap, state);
          void writeNoteCache(docId, state);
        }
        ready();
      })
      .catch(() => {
        ready();
      });
    const giveUp = window.setTimeout(ready, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(giveUp);
      provider?.off("synced", ready);
    };
  }, [docId, token, role, userId, name, image, initialState]);

  if (!session || !noteReady) {
    return <EditorBodySkeleton />;
  }

  return <CollabEditor key={docId} docId={docId} session={session} />;
}
