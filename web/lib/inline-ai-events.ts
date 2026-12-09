export type InlineAiOpenDetail = {
  anchor?: "caret" | "fab";
  deleteRange?: { from: number; to: number };
  preset?: string;
};

const EVENT = "syncpad:open-inline-ai";

export function requestInlineAi(detail: InlineAiOpenDetail = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<InlineAiOpenDetail>(EVENT, { detail }));
}

export function onInlineAiRequest(handler: (detail: InlineAiOpenDetail) => void) {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    handler((event as CustomEvent<InlineAiOpenDetail>).detail ?? {});
  };
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}