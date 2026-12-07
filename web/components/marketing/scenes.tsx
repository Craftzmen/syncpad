import Image from "next/image";
import {
  Code2,
  FileCode,
  FilePlus,
  FileText,
  History,
  ListTree,
  Pin,
  Search,
  Share2,
  Trash2,
} from "lucide-react";

import { Mark } from "@/components/marketing/frame";

export function Face({
  letter,
  className,
  ring = false,
}: {
  letter: string;
  className: string;
  ring?: boolean;
}) {
  return (
    <span
      className={`flex size-7 items-center justify-center rounded-full text-[12px] font-medium ${className} ${ring ? "ring-2 ring-white" : ""}`}
    >
      {letter}
    </span>
  );
}

export function CursorLine() {
  return (
    <p className="pt-7 text-[15px] leading-7 text-[#37352f]">
      Ship the editor first.
      <span className="relative mx-0.5 inline-block w-0.5 bg-[#db2777] align-middle">
        <span className="absolute bottom-[calc(100%+4px)] left-0 rounded-full bg-[#db2777] px-2 py-0.5 text-[12px] leading-4 font-semibold whitespace-nowrap text-white shadow-[0_0_0_2px_#fff,0_4px_14px_rgba(0,0,0,0.18)]">
          Amina
        </span>
        <span className="invisible">.</span>
      </span>{" "}
      Sharing and presence stay on the page.
    </p>
  );
}

export function CommentScene() {
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
      <div>
        <p className="text-[15px] leading-7 text-[#37352f]">
          Keep the launch note on this page
          <span className="mx-0.5 border-b-2 border-[#f2c94c] bg-[#fff6d8]"> and leave the older draft in history</span>.
        </p>
      </div>
      <div className="rounded-xl border border-black/[0.08] bg-[#fffdf8] p-3 shadow-[0_8px_24px_-18px_rgba(0,0,0,0.4)]">
        <div className="flex items-center gap-2">
          <Face letter="A" className="size-6 text-[11px] bg-[#f3d7c3] text-[#6b3d24]" />
          <p className="text-[12px] font-medium">Amina</p>
        </div>
        <p className="mt-2 text-[13px] leading-5 text-black/70">
          Can we keep this sentence, and restore yesterday if the launch copy moves?
        </p>
      </div>
    </div>
  );
}

export function ShareScene() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-black/[0.08] bg-[#fafafa] p-4">
        <div className="flex items-center gap-2.5">
          <Mark icon={Share2} />
          <p className="text-[13px] font-medium">Share Product brief</p>
        </div>
        <div className="mt-3 flex gap-2">
          <div className="h-9 flex-1 rounded-lg border border-black/[0.08] bg-white px-3 text-[13px] leading-9 text-black/35">
            name@email.com
          </div>
          <span className="inline-flex h-9 items-center rounded-lg bg-[#191919] px-3 text-[13px] font-medium text-white">
            Invite
          </span>
        </div>
        <ul className="mt-4 space-y-2 text-[13px]">
          <li className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
            <span className="flex items-center gap-2">
              <Face letter="A" className="size-6 text-[11px] bg-[#f3d7c3] text-[#6b3d24]" />
              Amina
            </span>
            <span className="text-black/45">Can edit</span>
          </li>
          <li className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
            <span className="flex items-center gap-2">
              <Face letter="M" className="size-6 text-[11px] bg-[#d7e4f7] text-[#23406b]" />
              Malik
            </span>
            <span className="text-black/45">Can view</span>
          </li>
        </ul>
      </div>
      <div className="rounded-xl border border-black/[0.08] bg-[#f7f7f5] p-4">
        <p className="px-2 pb-1 text-[11px] font-medium text-black/40">Shared</p>
        <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-[14px] font-medium shadow-[0_0_0_1px_rgba(0,0,0,0.04)]">
          <FileText className="size-4 text-black/45" strokeWidth={1.75} aria-hidden />
          Product brief
        </div>
        <p className="mt-3 px-2 text-[12px] leading-5 text-black/45">
          The page shows up in Malik&apos;s sidebar while SyncPad is open.
        </p>
      </div>
    </div>
  );
}

const VERSIONS = [
  { when: "Today, 4:12 PM", label: "Launch copy", icon: History },
  { when: "Yesterday", label: "First draft", icon: FileText },
  { when: "Monday", label: "Outline", icon: ListTree },
] as const;

export function HistoryScene() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {VERSIONS.map((version, index) => {
        const selected = index === 0;
        return (
          <div
            key={version.label}
            className={`flex items-center gap-3 rounded-xl border px-3 py-3 ${selected ? "border-[#191919] bg-[#191919] text-white" : "border-black/[0.08] bg-[#fafafa]"}`}
          >
            <Mark icon={version.icon} tone={selected ? "ink" : "paper"} />
            <div className="min-w-0">
              <p className={`text-[12px] ${selected ? "text-white/60" : "text-black/40"}`}>{version.when}</p>
              <p className="mt-0.5 text-[14px] font-medium">{version.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SidebarScene() {
  return (
    <div className="overflow-hidden rounded-xl border border-black/[0.08] bg-[#f7f7f5]">
      <div className="space-y-1 px-2 py-3 text-[13px]">
        <p className="px-2 pt-1 pb-1 text-[11px] font-medium text-black/40">Pinned</p>
        <div className="flex items-center gap-2 rounded-md bg-black/[0.06] px-2 py-1.5 font-medium">
          <FileText className="size-3.5 shrink-0 text-black/55" strokeWidth={1.75} aria-hidden />
          <span className="min-w-0 flex-1">Product brief</span>
          <Pin className="size-3.5 text-black/35" strokeWidth={1.75} aria-hidden />
        </div>
        <p className="px-2 pt-3 pb-1 text-[11px] font-medium text-black/40">Shared</p>
        <div className="flex items-center gap-2 px-2 py-1.5 text-black/70">
          <FileText className="size-3.5 shrink-0 text-black/40" strokeWidth={1.75} aria-hidden />
          Launch notes
        </div>
        <p className="px-2 pt-3 pb-1 text-[11px] font-medium text-black/40">Private</p>
        <div className="flex items-center gap-2 px-2 py-1.5 text-black/70">
          <FileText className="size-3.5 shrink-0 text-black/40" strokeWidth={1.75} aria-hidden />
          Research
        </div>
        <div className="flex items-center gap-2 px-2 py-1.5 text-black/70">
          <FileText className="size-3.5 shrink-0 text-black/40" strokeWidth={1.75} aria-hidden />
          Ideas
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-black/[0.06] px-2 pt-3 text-black/55">
          <Trash2 className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
          Trash
        </div>
      </div>
    </div>
  );
}

export function PaletteScene() {
  return (
    <div className="overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-[0_16px_40px_-28px_rgba(0,0,0,0.45)]">
      <div className="flex items-center gap-2 border-b border-black/[0.06] px-3 py-2.5 text-[13px] text-black/35">
        <Search className="size-3.5" strokeWidth={1.75} aria-hidden />
        Search pages and actions
      </div>
      <div className="space-y-1 p-2 text-[13px]">
        <p className="px-2 pt-1 text-[11px] font-medium text-black/35">Pinned</p>
        <div className="flex items-center gap-2 rounded-md bg-black/[0.05] px-2 py-1.5 font-medium">
          <FileText className="size-3.5 text-black/45" strokeWidth={1.75} aria-hidden />
          Product brief
        </div>
        <p className="px-2 pt-2 text-[11px] font-medium text-black/35">Shared</p>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <FileText className="size-3.5 text-black/40" strokeWidth={1.75} aria-hidden />
          Launch notes
        </div>
        <div className="mt-1 flex items-center gap-2 border-t border-black/[0.06] px-2 py-2 text-black/55">
          <FilePlus className="size-3.5" strokeWidth={1.75} aria-hidden />
          New page
        </div>
      </div>
    </div>
  );
}

export function PagePicture({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="relative my-1 h-28 overflow-hidden rounded-md sm:h-32">
      <Image src={src} alt={alt} fill sizes="520px" className="object-cover" />
    </figure>
  );
}

export function PageChromeScene() {
  return (
    <div className="overflow-hidden rounded-xl border border-black/[0.08] bg-white">
      <div className="relative h-28 sm:h-32">
        <Image
          src="/covers/forest.jpg"
          alt=""
          fill
          sizes="640px"
          className="object-cover object-[center_60%]"
        />
      </div>
      <div className="px-5 pb-5">
        <div className="-mt-5 flex size-10 items-center justify-center rounded-lg bg-white text-[18px] shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_16px_-12px_rgba(0,0,0,0.4)]">
          📄
        </div>
        <p className="mt-3 text-[22px] font-semibold tracking-[-0.03em]">Product brief</p>
        <p className="mt-2 text-[14px] leading-6 text-black/60">
          The cover stays behind the icon. The title is the name of the page.
        </p>
      </div>
    </div>
  );
}

export function ComposedPage() {
  return (
    <div className="space-y-3 text-[14px] leading-6 text-[#37352f]">
      <p className="text-[22px] font-semibold tracking-[-0.03em] text-[#191919]">Launch note</p>
      <p>The decisions for the release live on this page.</p>
      <PagePicture src="/covers/bloom.jpg" alt="A picture sitting in the writing, between two paragraphs" />
      <div className="flex gap-2 rounded-lg bg-[#f7f6f3] px-3 py-2.5">
        <span>💡</span>
        <span>Ship the editor first. Sharing and presence stay on the page.</span>
      </div>
      <p className="border-l-2 border-black/15 pl-3 text-black/60">
        Keep the page calm. The writing is the interface.
      </p>
      <ul className="space-y-1 pl-1">
        <li className="flex gap-2"><span className="text-black/35">•</span>Headings, lists, and to-dos</li>
        <li className="flex gap-2"><span className="mt-1 flex size-3.5 items-center justify-center rounded border border-black/20 text-[10px] text-[#2383e2]">✓</span>Invite Amina to edit</li>
      </ul>
      <pre className="overflow-x-auto rounded-lg bg-[#f7f6f3] px-3 py-2.5 font-mono text-[12.5px] leading-5">
        <span className="text-[#d73a49]">const</span> role = <span className="text-[#032f62]">&quot;edit&quot;</span>
      </pre>
      <div className="overflow-hidden rounded-lg border border-black/[0.08] text-[13px]">
        <div className="grid grid-cols-2 bg-[#f7f7f5] font-medium">
          <div className="px-3 py-2">Name</div>
          <div className="border-l border-black/[0.06] px-3 py-2">Access</div>
        </div>
        <div className="grid grid-cols-2 border-t border-black/[0.06]">
          <div className="px-3 py-2">Amina</div>
          <div className="border-l border-black/[0.06] px-3 py-2">Edit</div>
        </div>
        <div className="grid grid-cols-2 border-t border-black/[0.06]">
          <div className="px-3 py-2">Malik</div>
          <div className="border-l border-black/[0.06] px-3 py-2">View</div>
        </div>
      </div>
    </div>
  );
}

const EXPORTS = [
  { name: "PDF", detail: "Downloads the page as a PDF file.", icon: FileText },
  { name: "HTML", detail: "A single file that opens in a browser.", icon: Code2 },
  { name: "Markdown", detail: "Headings, lists, tables, code, and images.", icon: FileCode },
] as const;

export function ExportScene() {
  return (
    <ul className="grid gap-2 sm:grid-cols-3">
      {EXPORTS.map((format) => (
        <li key={format.name} className="flex items-start gap-3 rounded-xl border border-black/[0.08] bg-[#fafafa] px-3 py-3">
          <Mark icon={format.icon} />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold">{format.name}</p>
            <p className="mt-0.5 text-[13px] leading-5 text-black/55">{format.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
