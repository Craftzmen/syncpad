export type InlineAiOpenDetail = {
  anchor?: "caret" | "fab";
  deleteRange?: { from: number; to: number };
  preset?: string;
};

const OPEN_EVENT = "syncpad:open-inline-ai";
const OPEN_STATE_EVENT = "syncpad:inline-ai-open";

export function requestInlineAi(detail: InlineAiOpenDetail = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<InlineAiOpenDetail>(OPEN_EVENT, { detail }));
}

export function onInlineAiRequest(handler: (detail: InlineAiOpenDetail) => void) {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    handler((event as CustomEvent<InlineAiOpenDetail>).detail ?? {});
  };
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}

export function setInlineAiOpen(open: boolean) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_STATE_EVENT, { detail: open }));
}

export function onInlineAiOpenChange(handler: (open: boolean) => void) {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    handler(Boolean((event as CustomEvent<boolean>).detail));
  };
  window.addEventListener(OPEN_STATE_EVENT, listener);
  return () => window.removeEventListener(OPEN_STATE_EVENT, listener);
}