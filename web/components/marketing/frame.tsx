import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const TONES = {
  white: "bg-white",
  cream: "bg-[#f7f6f3]",
  blue: "bg-[#eef3fb]",
  peach: "bg-[#fbf4ef]",
  green: "bg-[#f3f7f2]",
  ink: "bg-[#191919] text-white",
} as const;

export function Band({
  tone = "white",
  children,
  className,
  tight = false,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
  className?: string;
  tight?: boolean;
}) {
  return (
    <section className={cn(TONES[tone], className)}>
      <div
        className={cn(
          "mx-auto w-full max-w-6xl px-5 sm:px-8",
          tight ? "py-10 sm:py-14" : "py-16 sm:py-24",
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function Intro({
  eyebrow,
  title,
  body,
  light = false,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  light?: boolean;
}) {
  return (
    <div className="max-w-2xl">
      <p className={cn("text-[13px] font-medium", light ? "text-white/55" : "text-black/45")}>
        {eyebrow}
      </p>
      <h2
        className={cn(
          "mt-2 text-[32px] leading-[1.12] font-semibold tracking-[-0.035em] text-balance sm:text-[40px]",
          light ? "text-white" : "text-[#191919]",
        )}
      >
        {title}
      </h2>
      {body ? (
        <p className={cn("mt-4 text-[16px] leading-7", light ? "text-white/70" : "text-black/60")}>
          {body}
        </p>
      ) : null}
    </div>
  );
}

export function Mark({
  icon: Icon,
  tone = "paper",
}: {
  icon: LucideIcon;
  tone?: "paper" | "ink";
}) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg",
        tone === "ink" ? "bg-white/15 text-white" : "bg-[#f1f0ed] text-[#37352f]",
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden />
    </span>
  );
}

export function Scene({
  children,
  label,
}: {
  children: ReactNode;
  label?: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white text-[#191919] shadow-[0_18px_50px_-32px_rgba(15,15,15,0.4)]">
      {label ? (
        <div className="border-b border-black/[0.06] px-4 py-2.5 text-[12px] text-black/45">{label}</div>
      ) : null}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

export function PrimaryLink({
  href,
  children,
  light = false,
}: {
  href: string;
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-10 items-center rounded-lg px-4 text-[14px] font-medium",
        light ? "bg-white text-[#191919] hover:bg-white/90" : "bg-[#191919] text-white hover:bg-black",
      )}
    >
      {children}
    </Link>
  );
}

export function QuietLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center rounded-lg border border-black/[0.08] bg-white px-4 text-[14px] font-medium text-[#191919] hover:bg-black/[0.03]"
    >
      {children}
    </Link>
  );
}
