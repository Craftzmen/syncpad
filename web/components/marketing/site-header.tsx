"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

import { Wordmark } from "@/components/auth-pages";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/product", label: "Product" },
  { href: "/writing", label: "Writing" },
  { href: "/together", label: "Together" },
] as const;

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const accountHref = signedIn ? "/dashboard" : "/login";
  const accountLabel = signedIn ? "Open SyncPad" : "Sign in";

  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-5 sm:px-8">
        <Wordmark />
        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Primary">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={navClass(pathname === link.href)}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Link href={accountHref} className="ml-auto hidden h-8 items-center rounded-lg border border-black/[0.08] bg-white px-3 text-[13px] font-medium text-[#191919] hover:bg-black/[0.03] md:inline-flex">
          {accountLabel}
        </Link>
        <button
          type="button"
          className="ml-auto inline-flex size-9 items-center justify-center rounded-lg text-[#191919] hover:bg-black/[0.04] md:hidden"
          aria-expanded={open}
          aria-controls="marketing-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>
      {open ? (
        <div id="marketing-menu" className="border-t border-black/[0.06] bg-white px-5 py-3 md:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className={cn(navClass(pathname === link.href), "px-2 py-2.5")}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={accountHref}
              className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-[#191919] text-[14px] font-medium text-white"
            >
              {accountLabel}
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

function navClass(active: boolean) {
  return cn(
    "rounded-md px-2.5 py-1.5 text-[14px]",
    active ? "bg-black/[0.05] font-medium text-[#191919]" : "text-black/55 hover:text-[#191919]",
  );
}
