export async function fetchAskAi(options: {
  documentId: string;
  prompt: string;
  context?: string;
}) {
  const response = await fetch("/api/ai/ask", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(options),
  });
  const data = (await response.json().catch(() => ({}))) as {
    text?: string;
    error?: string;
  };
  return { response, data };
}

export async function fetchChatReply(options: {
  chatId: string;
  content: string;
  documentId?: string | null;
}) {
  const response = await fetch(`/api/ai/chats/${options.chatId}/messages`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: options.content,
      documentId: options.documentId ?? undefined,
    }),
  });
  const data = (await response.json().catch(() => ({}))) as {
    message?: { role: string; content: string };
    error?: string;
  };
  return { response, data };
}