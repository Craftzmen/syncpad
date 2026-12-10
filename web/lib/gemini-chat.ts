import type { ChatAttachmentPayload } from "@/lib/ai-attachments";
import { geminiApiKey, geminiModel } from "@/lib/gemini";

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
  attachments?: ChatAttachmentPayload[];
};

type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

function partsForTurn(turn: ChatTurn): GeminiPart[] {
  const parts: GeminiPart[] = [];
  for (const file of turn.attachments ?? []) {
    parts.push({
      inlineData: { mimeType: file.mimeType, data: file.data },
    });
  }
  parts.push({ text: turn.content.trim() || "Describe the attached file(s)." });
  return parts;
}

export function buildGeminiContents(history: ChatTurn[]) {
  return history.map((turn) => ({
    role: turn.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: partsForTurn(turn),
  }));
}

export type GeminiStreamPart =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; args: Record<string, unknown> };

export async function* streamChatWithGemini(options: {
  system: string;
  history: ChatTurn[];
  tools?: unknown[];
}): AsyncGenerator<GeminiStreamPart, void, unknown> {
  const apiKey = geminiApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const model = geminiModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: options.system }],
      },
      contents: buildGeminiContents(options.history),
      generationConfig: {
        maxOutputTokens: 8192,
        temperature: 0.7,
      },
      ...(options.tools ? { tools: options.tools } : {}),
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    let message = "Gemini request failed";
    try {
      const parsed = JSON.parse(detail) as { error?: { message?: string } };
      message = parsed.error?.message ?? message;
    } catch {
      if (detail) message = detail.slice(0, 240);
    }
    throw new Error(message);
  }

  if (!response.body) throw new Error("Empty stream body");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{
                text?: string;
                functionCall?: { name?: string; args?: unknown };
              }>;
            };
          }>;
        };
        for (const part of json.candidates?.[0]?.content?.parts ?? []) {
          if (part.text) yield { type: "text", text: part.text };
          if (part.functionCall?.name) {
            yield {
              type: "tool",
              name: part.functionCall.name,
              args: toolArgs(part.functionCall.args),
            };
          }
        }
      } catch {
        // Skip malformed chunks.
      }
    }
  }
}

function toolArgs(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (value && typeof value === "object") return value as Record<string, unknown>;
  return {};
}