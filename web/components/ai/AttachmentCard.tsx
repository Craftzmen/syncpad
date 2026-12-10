"use client";

import { FileText, X } from "lucide-react";
import { useEffect, useState } from "react";

import type { ChatAttachmentPayload } from "@/lib/ai-attachments";
import { cachedFilePreview, filePreviewUrl } from "@/lib/file-preview";

export function AttachmentCard({
  file,
  onRemove,
}: {
  file: ChatAttachmentPayload;
  onRemove?: () => void;
}) {
  const preview = useFilePreview(file);
  const image = file.mimeType.startsWith("image/")
    ? `data:${file.mimeType};base64,${file.data}`
    : preview.url;

  return (
    <div className="group relative w-[156px] shrink-0 overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <div className="relative h-[148px] overflow-hidden bg-[#f3f3f3]">
        {image ? (
          <img src={image} alt="" className="size-full object-cover object-top" />
        ) : preview.status === "error" ? (
          <DocumentSheet mimeType={file.mimeType} />
        ) : (
          <div className="h-full animate-pulse bg-[#ececec]" />
        )}
      </div>
      <p className="truncate px-2.5 py-2 text-[12px] leading-4 text-[#0d0d0d]" title={file.name}>
        {file.name}
      </p>
      {onRemove ? (
        <button
          type="button"
          aria-label={`Remove ${file.name}`}
          onClick={onRemove}
          className="absolute top-1.5 right-1.5 inline-flex size-5 items-center justify-center rounded-full bg-[#0d0d0d]/80 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        >
          <X className="size-3" strokeWidth={2.5} />
        </button>
      ) : null}
    </div>
  );
}

function useFilePreview(file: ChatAttachmentPayload) {
  const [url, setUrl] = useState<string | null>(() => cachedFilePreview(file.id));
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    file.mimeType.startsWith("image/") || cachedFilePreview(file.id) ? "ready" : "loading",
  );

  useEffect(() => {
    if (file.mimeType.startsWith("image/")) return;
    const cached = cachedFilePreview(file.id);
    if (cached) {
      setUrl(cached);
      setStatus("ready");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    void filePreviewUrl(file)
      .then((next) => {
        if (cancelled) return;
        if (!next) {
          setStatus("error");
          return;
        }
        setUrl(next);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  return { url, status };
}

function DocumentSheet({ mimeType }: { mimeType: string }) {
  const label = mimeType === "application/pdf" ? "PDF" : "TXT";
  return (
    <div className="flex h-full flex-col bg-white px-3 pt-3 pb-2">
      <div className="space-y-1.5">
        <div className="h-1.5 w-4/5 rounded-full bg-[#ececec]" />
        <div className="h-1.5 w-full rounded-full bg-[#f2f2f2]" />
        <div className="h-1.5 w-11/12 rounded-full bg-[#f2f2f2]" />
        <div className="h-1.5 w-3/4 rounded-full bg-[#f2f2f2]" />
      </div>
      <span className="mt-auto inline-flex w-fit items-center gap-1 rounded bg-[#f4f4f4] px-1.5 py-0.5 text-[10px] font-medium text-[#c23b2e]">
        <FileText className="size-3" />
        {label}
      </span>
    </div>
  );
}
