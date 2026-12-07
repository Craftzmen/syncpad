import { FileText } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

export function SyncMark({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="currentColor"
        fillOpacity="0.42"
        d="M5.5 3h4.5a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
      />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M10.25 6.75h8a2.25 2.25 0 0 1 2.25 2.25v9.75A2.25 2.25 0 0 1 18.25 21h-8a2.25 2.25 0 0 1-2.25-2.25V9A2.25 2.25 0 0 1 10.25 6.75Zm1.9 3.6h5.7v1.2h-5.7v-1.2Zm0 2.8h3.7v1.2h-3.7v-1.2Z"
      />
    </svg>
  );
}

export function GitHubIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.7 7.7 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
      />
    </svg>
  );
}

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-[#191919]">
      <span className="flex size-8 items-center justify-center rounded-[10px] bg-black text-white">
        <SyncMark className="size-[18px]" />
      </span>
      <span className="text-[15px] font-semibold tracking-[-0.02em]">SyncPad</span>
    </Link>
  );
}

export function ProductPreview({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-[0_28px_70px_-36px_rgba(15,15,15,0.55)]"
      aria-hidden
    >
      <div className={`flex ${compact ? "h-[340px]" : "h-[440px] max-h-[58vh] min-h-[320px]"}`}>
        <aside className="hidden w-[210px] shrink-0 flex-col border-r border-black/[0.06] bg-[#f7f7f5] sm:flex">
          <div className="flex h-12 items-center gap-2 px-3">
            <span className="flex size-7 items-center justify-center rounded-lg bg-black text-white">
              <SyncMark className="size-4" />
            </span>
            <span className="text-[13px] font-semibold tracking-[-0.02em]">SyncPad</span>
          </div>
          <div className="px-2 pb-3 text-[13px]">
            <p className="px-2 pt-1 pb-1 text-[11px] font-medium text-black/40">Pinned</p>
            <div className="flex items-center gap-2 rounded-md bg-black/[0.06] px-2 py-1.5 font-medium">
              <FileText className="size-3.5 text-black/50" strokeWidth={1.75} aria-hidden />
              Product brief
            </div>
            <p className="px-2 pt-3 pb-1 text-[11px] font-medium text-black/40">Shared</p>
            <div className="flex items-center gap-2 px-2 py-1.5 text-black/65">
              <FileText className="size-3.5 text-black/35" strokeWidth={1.75} aria-hidden />
              Launch notes
            </div>
            <p className="px-2 pt-3 pb-1 text-[11px] font-medium text-black/40">Private</p>
            <div className="flex items-center gap-2 px-2 py-1.5 text-black/65">
              <FileText className="size-3.5 text-black/35" strokeWidth={1.75} aria-hidden />
              Research
            </div>
            <div className="flex items-center gap-2 px-2 py-1.5 text-black/65">
              <FileText className="size-3.5 text-black/35" strokeWidth={1.75} aria-hidden />
              Ideas
            </div>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col bg-white">
          <div className="flex h-12 shrink-0 items-center gap-3 border-b border-black/[0.06] px-4">
            <span className="truncate text-[13px] text-black/50">Product brief</span>
            <span className="ml-auto flex items-center">
              <PreviewFace letter="A" className="bg-[#f3d7c3] text-[#6b3d24]" />
              <PreviewFace letter="M" className="-ml-1.5 bg-[#d7e4f7] text-[#23406b]" ring />
            </span>
            <span className="rounded-md bg-[#191919] px-2.5 py-1 text-[12px] font-medium text-white">
              Share
            </span>
          </div>
          <div className={`min-h-0 flex-1 overflow-hidden ${compact ? "px-5 pt-5" : "px-6 pt-8 sm:px-10"}`}>
            <h3
              className={`leading-none font-semibold tracking-[-0.03em] text-[#191919] ${compact ? "text-[26px]" : "text-[32px]"}`}
            >
              Product brief
            </h3>
            <p className="mt-4 max-w-md text-[14.5px] leading-6 text-black/70">
              A shared page for the launch, with the decisions written once and kept current.
            </p>
            <div className="mt-4 flex max-w-md gap-2 rounded-md bg-[#f7f6f3] px-3 py-2.5 text-[14px] leading-6 text-[#37352f]">
              <span className="text-[16px] leading-6">💡</span>
              <span>Ship the editor first. Sharing and presence stay on the page.</span>
            </div>
            <p className="mt-4 max-w-md border-l-2 border-black/15 pl-3 text-[14px] leading-6 text-black/55">
              Keep the page calm. The writing is the interface.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewFace({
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
      className={`flex size-6 items-center justify-center rounded-full text-[11px] font-medium ${className} ${ring ? "ring-2 ring-white" : ""}`}
    >
      {letter}
    </span>
  );
}

export function GoogleIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1C3.4 21.3 7.4 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.4 14.4c-.2-.7-.4-1.4-.4-2.4s.1-1.7.4-2.4V6.5H1.4C.5 8.3 0 10.1 0 12s.5 3.7 1.4 5.5l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.5l4 3.1C6.3 6.8 8.9 4.8 12 4.8z"
      />
    </svg>
  );
}

export function GoogleButton({
  children,
  full = false,
  type = "button",
}: {
  children: ReactNode;
  full?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <Button
      type={type}
      size="lg"
      variant="outline"
      className={`h-10 gap-2 bg-white px-4 text-[14px] text-[#191919] hover:bg-black/[0.03] ${full ? "w-full" : ""}`}
    >
      <GoogleIcon />
      {children}
    </Button>
  );
}

export function GitHubButton({
  children,
  full = false,
  type = "button",
}: {
  children: ReactNode;
  full?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <Button
      type={type}
      size="lg"
      className={`h-10 gap-2 bg-[#191919] px-4 text-[14px] hover:bg-black ${full ? "w-full" : ""}`}
    >
      <GitHubIcon />
      {children}
    </Button>
  );
}
