import Link from "next/link";

import { Wordmark } from "@/components/auth-pages";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/product", label: "Product" },
  { href: "/writing", label: "Writing" },
  { href: "/together", label: "Together" },
] as const;

export function SiteFooter({ signedIn }: { signedIn: boolean }) {
  const accountHref = signedIn ? "/dashboard" : "/login";
  const accountLabel = signedIn ? "Open SyncPad" : "Sign in";

  return (
    <footer className="border-t border-black/[0.06] bg-[#f7f6f3]">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-sm text-[14px] leading-6 text-black/55">
            A calm editor for notes, specs, and shared documents. The people, the comments, and the access stay on the page.
          </p>
        </div>
        <div>
          <p className="text-[12px] font-medium tracking-[0.04em] text-black/40 uppercase">Product</p>
          <ul className="mt-3 space-y-2">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-[14px] text-[#191919]/80 hover:text-[#191919]">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[12px] font-medium tracking-[0.04em] text-black/40 uppercase">Account</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href={accountHref} className="text-[14px] text-[#191919]/80 hover:text-[#191919]">
                {accountLabel}
              </Link>
            </li>
            <li>
              <Link href="/login" className="text-[14px] text-[#191919]/80 hover:text-[#191919]">
                Google or GitHub
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-black/[0.06]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 text-[13px] text-black/40 sm:px-8">
          <span>SyncPad</span>
          <span>Real-time documents</span>
        </div>
      </div>
    </footer>
  );
}
