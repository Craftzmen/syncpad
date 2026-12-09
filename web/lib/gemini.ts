const DEFAULT_MODEL = "gemini-3-flash-preview";
const MAX_OUTPUT = 8192;

export function geminiApiKey() {
  return process.env.GEMINI_API_KEY?.trim() ?? "";
}

export function geminiModel() {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

export async function generateWithGemini(options: {
  system: string;
  user: string;
}): Promise<{ text: string } | { error: string; status: number }> {
  const apiKey = geminiApiKey();
  if (!apiKey) {
    return {
      error:
        "AI is not configured. Add GEMINI_API_KEY from Google AI Studio (free): https://aistudio.google.com/apikey",
      status: 503,
    };
  }

  const model = geminiModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: options.system }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: options.user }],
        },
      ],
      generationConfig: {
        maxOutputTokens: MAX_OUTPUT,
        temperature: 0.7,
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    let message = "Gemini request failed";
    try {
      const parsed = JSON.parse(detail) as {
        error?: { message?: string };
      };
      message = parsed.error?.message ?? message;
    } catch {
      if (detail) message = detail.slice(0, 240);
    }
    return { error: message, status: response.status === 429 ? 429 : 502 };
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    return { error: "The model returned an empty response.", status: 502 };
  }

  return { text };
}