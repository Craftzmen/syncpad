"use client";

import { Sparkles } from "lucide-react";

import { requestInlineAi } from "@/lib/inline-ai-events";
import { cn } from "@/lib/utils";

export function AiFab({ className }: { className?: string }) {
  return (
    <button
      type="button"
      title="Ask AI"
      aria-label="Ask AI"
      className={cn(
        "fixed right-5 bottom-5 z-[70] inline-flex size-12 items-center justify-center rounded-full",
        "bg-[#37352f] text-white shadow-[0_8px_28px_rgba(15,15,15,0.22)] ring-4 ring-white transition-transform hover:scale-[1.03] active:scale-[0.98]",
        className,
      )}
      onClick={() => requestInlineAi({ anchor: "fab" })}
    >
      <Sparkles className="size-5" />
    </button>
  );
}