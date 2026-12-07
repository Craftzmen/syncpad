import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";
import {
  Bookmark,
  Code,
  Heading1,
  Heading2,
  Image as ImageIcon,
  List,
  ListOrdered,
  ListTodo,
  ListTree,
  MessageSquare,
  Minus,
  Quote,
  Sigma,
  SquareFunction,
  Table,
  Type,
  Video,
  Workflow,
  ChevronsUpDown,
} from "lucide-react";

import { Band, Intro, Mark, Scene } from "@/components/marketing/frame";
import { ComposedPage, PagePicture } from "@/components/marketing/scenes";

export const metadata: Metadata = {
  title: "Writing — SyncPad",
  description:
    "The SyncPad blocks: text, lists, callouts, code, tables, media, math, diagrams, and a table of contents.",
};

const GROUPS = [
  {
    name: "Suggested",
    tone: "cream",
    title: "The blocks that start most pages.",
    intro: "Listed first when you press /. Text, a to-do, a large heading, a bulleted list, and a callout.",
    items: [
      ["Text", "A plain paragraph. Press Enter to start the next one."],
      ["To-do list", "A checkbox and a line. Check it off as the work is done."],
      ["Heading 1", "The large heading inside the page, under the page title."],
      ["Bulleted list", "A short list of points, with room to nest another list inside an item."],
      ["Callout", "A tinted note with an emoji, for the decision you want seen first."],
    ],
  },
  {
    name: "Basic blocks",
    tone: "blue",
    title: "Structure for a longer page.",
    intro: "Smaller headings, numbered lists, toggles, quotes, a divider, and code.",
    items: [
      ["Heading 2 and Heading 3", "Two smaller heading sizes for sections inside the page."],
      ["Numbered list", "Steps in order. The numbers follow the items you add."],
      ["Toggle", "A summary line that opens onto the blocks underneath it."],
      ["Quote", "A passage set off with a bar, for a line you are answering."],
      ["Divider", "A horizontal rule between two parts of the page."],
      ["Code", "A code block with a language, so the syntax stays readable."],
    ],
  },
  {
    name: "Media",
    tone: "peach",
    title: "Pictures, video, and links.",
    intro: "An image or a video can be resized from the corner after it is on the page. A bookmark shows a link as a card.",
    items: [
      ["Image", "Drop a picture onto the page. Drag a corner to resize it."],
      ["Video", "Add a video file, or a YouTube link. Resize it from the corner the same way."],
      ["Bookmark", "A link shown as a card, with the title and the site."],
    ],
  },
  {
    name: "Advanced",
    tone: "green",
    title: "Tables, formulas, and diagrams.",
    intro: "A table, inline and block LaTeX, a Mermaid diagram, and a table of contents built from the headings.",
    items: [
      ["Table", "Rows and columns, with a header row. Add, remove, and resize from the table controls."],
      ["Inline equation", "A LaTeX formula inside a sentence."],
      ["Block equation", "A LaTeX formula on its own line, centered."],
      ["Mermaid", "A diagram drawn from a short text description."],
      ["Table of contents", "The headings on the page, listed so a long document can be scanned."],
    ],
  },
] as const;

const BLOCK_ICONS: Record<string, LucideIcon> = {
  Text: Type,
  "To-do list": ListTodo,
  "Heading 1": Heading1,
  "Bulleted list": List,
  Callout: MessageSquare,
  "Heading 2 and Heading 3": Heading2,
  "Numbered list": ListOrdered,
  Toggle: ChevronsUpDown,
  Quote,
  Divider: Minus,
  Code,
  Image: ImageIcon,
  Video,
  Bookmark,
  Table,
  "Inline equation": Sigma,
  "Block equation": SquareFunction,
  Mermaid: Workflow,
  "Table of contents": ListTree,
};

export default function WritingPage() {
  return (
    <>
      <Band>
        <Intro
          eyebrow="Writing"
          title="Press / and build the page from blocks."
          body="The slash menu is grouped the same way in the editor: Suggested, Basic blocks, Media, and Advanced. Everything below is a block you can insert today."
        />
      </Band>

      {GROUPS.map((group) => (
        <Band key={group.name} tone={group.tone} className="border-t border-black/[0.04]">
          <Intro eyebrow={group.name} title={group.title} body={group.intro} />
          {group.name === "Media" ? (
            <div className="mt-8 max-w-xl">
              <Scene label="On the page">
                <p className="text-[15px] leading-7">The picture stays in the writing.</p>
                <div className="mt-3">
                  <PagePicture src="/covers/bloom.jpg" alt="A picture dropped into the page, with writing above and below it" />
                </div>
                <p className="mt-3 text-[14px] leading-6 text-black/55">Drag a corner when it should be smaller.</p>
              </Scene>
            </div>
          ) : null}
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {group.items.map(([name, detail]) => (
              <li key={name} className="flex items-start gap-3 rounded-2xl border border-black/[0.06] bg-white px-4 py-4">
                <Mark icon={BLOCK_ICONS[name]} />
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold tracking-[-0.02em]">{name}</h3>
                  <p className="mt-1 text-[14px] leading-6 text-black/60">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </Band>
      ))}

      <Band>
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
          <Intro
            eyebrow="On one page"
            title="A launch note uses several blocks at once."
            body="A heading, a callout, a quote, a to-do, a code block, and a table can live in the same document. The people on the page see that document as it changes."
          />
          <Scene label="Launch note">
            <ComposedPage />
          </Scene>
        </div>
      </Band>
    </>
  );
}
