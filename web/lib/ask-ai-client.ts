import type { ChatAttachmentPayload } from "@/lib/ai-attachments";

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

export type StreamChatHandlers = {
  onDelta: (text: string) => void;
  onDone: (payload: {
    message: { id: string; role: string; content: string };
    title?: string;
  }) => void;
  onError: (error: string) => void;
};

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === "AbortError";
}

export async function streamChatMessage(
  chatId: string,
  options: {
    content: string;
    attachments?: ChatAttachmentPayload[];
    signal?: AbortSignal;
  },
  handlers: StreamChatHandlers,
) {
  try {
    const response = await fetch(`/api/ai/chats/${chatId}/messages`, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        content: options.content,
        attachments: options.attachments,
      }),
      signal: options.signal,
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      handlers.onError(data.error ?? "Message failed");
      return;
    }

    if (!response.body) {
      handlers.onError("Empty response");
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        const line = part
          .split("\n")
          .map((row) => row.trim())
          .find((row) => row.startsWith("data:"));
        if (!line) continue;
        const json = line.slice(5).trim();
        if (!json) continue;
        try {
          const event = JSON.parse(json) as {
            type: string;
            text?: string;
            error?: string;
            message?: { id: string; role: string; content: string };
            title?: string;
          };
          if (event.type === "delta" && event.text) handlers.onDelta(event.text);
          if (event.type === "error") handlers.onError(event.error ?? "Stream error");
          if (event.type === "done" && event.message) {
            handlers.onDone({ message: event.message, title: event.title });
          }
        } catch {
          // ignore malformed chunks
        }
      }
    }
  } catch (error) {
    if (options.signal?.aborted || isAbortError(error)) return;
    handlers.onError(error instanceof Error ? error.message : "Message failed");
  }
}