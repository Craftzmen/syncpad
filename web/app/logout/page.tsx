"use client";

import { useRouter } from "next/navigation";

import { SignOutDialog } from "@/components/SignOutDialog";

export default function LogoutPage() {
  const router = useRouter();

  return (
    <div className="min-h-full bg-[#f7f6f3]">
      <SignOutDialog
        open
        onOpenChange={(next) => {
          if (!next) router.push("/dashboard");
        }}
      />
    </div>
  );
}
