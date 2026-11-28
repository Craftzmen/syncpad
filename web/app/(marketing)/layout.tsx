import type { ReactNode } from "react";

import { auth } from "@/auth";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export const dynamic = "force-dynamic";

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  const signedIn = Boolean(session?.user);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain bg-white text-[#191919]">
      <SiteHeader signedIn={signedIn} />
      <div className="flex-1">{children}</div>
      <SiteFooter signedIn={signedIn} />
    </div>
  );
}
