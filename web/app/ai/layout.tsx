import { Suspense, type ReactNode } from "react";

export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function AiLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#f7f7f5] text-[#37352f]/40">
          Loading…
        </div>
      }
    >
      <AiGate>{children}</AiGate>
    </Suspense>
  );
}

async function AiGate({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <TooltipProvider>
      <div className="fixed inset-0 flex flex-col overflow-hidden bg-white">{children}</div>
    </TooltipProvider>
  );
}