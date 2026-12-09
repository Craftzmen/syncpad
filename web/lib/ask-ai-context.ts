let documentId: string | null = null;
let getPageText: (() => string) | null = null;

export function setAskAiContext(id: string, readText: () => string) {
  documentId = id;
  getPageText = readText;
}

export function clearAskAiContext() {
  documentId = null;
  getPageText = null;
}

export function askAiContext() {
  return { documentId, getPageText };
}