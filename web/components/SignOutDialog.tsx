"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export async function leaveSession() {
  const csrfRes = await fetch("/api/auth/csrf");
  const csrf = (await csrfRes.json().catch(() => ({}))) as { csrfToken?: string };
  if (!csrf.csrfToken) {
    throw new Error("Could not end this session. Try again.");
  }
  const res = await fetch("/api/auth/signout", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      csrfToken: csrf.csrfToken,
      callbackUrl: `${location.origin}/`,
    }),
  });
  if (!res.ok) {
    throw new Error("Could not end this session. Try again.");
  }
  window.location.assign("/");
}

export function SignOutDialog({
  open,
  onOpenChange,
  name,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name?: string | null;
}) {
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const signingOutRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const who = name?.trim();
  signingOutRef.current = signingOut;

  useEffect(() => {
    setMounted(true);
  }, []);

  function close() {
    if (signingOut) return;
    setError(null);
    onOpenChange(false);
  }

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement;
    const frame = window.requestAnimationFrame(() => cancelRef.current?.focus());
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape" || signingOutRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      setError(null);
      onOpenChange(false);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open, onOpenChange]);

  async function confirm() {
    if (signingOut) return;
    setSigningOut(true);
    setError(null);
    try {
      await leaveSession();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not end this session. Try again.");
      setSigningOut(false);
    }
  }

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#191919]/45"
        onClick={close}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative w-full max-w-[400px] rounded-xl border border-black/10 bg-white text-[#37352f] shadow-[0_16px_70px_rgba(15,15,15,0.22)]"
      >
        <div className="px-5 pt-5 pb-4">
          <h2 id={titleId} className="text-[15px] font-semibold tracking-[-0.01em]">
            Log out of SyncPad?
          </h2>
          <p id={descriptionId} className="mt-1.5 text-[13px] leading-5 text-[#37352f]/65">
            This ends the session on this browser. Sign in again to open your pages.
            Everything already saved stays on {who ? `${who}'s account` : "your account"}.
          </p>
          {error ? <p className="mt-3 text-[13px] text-[#c44742]">{error}</p> : null}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-black/[0.06] px-5 py-3">
          <button
            ref={cancelRef}
            type="button"
            className="h-8 rounded-md border border-black/10 bg-white px-3 text-[13px] font-medium text-[#37352f] hover:bg-[#f7f7f5] disabled:opacity-50"
            disabled={signingOut}
            onClick={close}
          >
            Cancel
          </button>
          <button
            type="button"
            className="h-8 rounded-md bg-[#37352f] px-3 text-[13px] font-medium text-white hover:bg-black disabled:opacity-50"
            disabled={signingOut}
            onClick={() => void confirm()}
          >
            {signingOut ? "Logging out…" : "Log out"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
