"use client";

import Link from "next/link";
import { MessageSquare, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { onInlineAiOpenChange, requestInlineAi } from "@/lib/inline-ai-events";
import { cn } from "@/lib/utils";

export function AiFab({ className }: { className?: string }) {
  const [inlineOpen, setInlineOpen] = useState(false);

  useEffect(() => onInlineAiOpenChange(setInlineOpen), []);

  if (inlineOpen) return null;

  return (
    <div
      className={cn(
        "fixed right-4 bottom-4 z-[68] flex items-center gap-1 rounded-full border border-black/[0.08] bg-white/95 p-1 shadow-[0_4px_24px_rgba(15,15,15,0.1)] backdrop-blur-sm",
        className,
      )}
    >
      <Link
        href="/ai"
        title="Open AI chat"
        className="inline-flex size-9 items-center justify-center rounded-full text-[#37352f]/55 transition-colors hover:bg-black/[0.04] hover:text-[#37352f]"
      >
        <MessageSquare className="size-[18px]" strokeWidth={1.75} />
      </Link>
      <button
        type="button"
        title="Ask AI on this page"
        aria-label="Ask AI on this page"
        className="inline-flex size-9 items-center justify-center rounded-full bg-[#37352f] text-white transition-opacity hover:opacity-90"
        onClick={() => requestInlineAi({ anchor: "fab" })}
      >
        <Sparkles className="size-[18px]" strokeWidth={1.75} />
      </button>
    </div>
  );
}