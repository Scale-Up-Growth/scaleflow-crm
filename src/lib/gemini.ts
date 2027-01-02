export interface GeminiMessage {
  role: "user" | "model";
  text: string;
}

export interface GeminiResult {
  ok: boolean;
  text?: string;
  model?: string;
  reason?: string;
}

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"] as const;

export async function callGeminiText(params: {
  systemPrompt: string;
  userPrompt: string;
  history?: GeminiMessage[];
  maxOutputTokens?: number;
  temperature?: number;
}): Promise<GeminiResult> {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return { ok: false, reason: "missing_api_key" };
  }

  const contents = [
    ...(params.history || []).slice(-6).map((m) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: m.text.slice(0, 1200) }],
    })),
    {
      role: "user",
      parts: [{ text: params.userPrompt.slice(0, 2000) }],
    },
  ];

  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemPrompt }],
          },
          contents,
          generationConfig: {
            temperature: params.temperature ?? 0.55,
            maxOutputTokens: params.maxOutputTokens ?? 320,
          },
        }),
      });

      if (!res.ok) {
        clearTimeout(timer);
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || "")
          .join("")
          .trim() || "";

      clearTimeout(timer);
      if (text) {
        return { ok: true, text, model };
      }
    } catch {
      clearTimeout(timer);
      continue;
    }
  }

  return { ok: false, reason: "gemini_unavailable" };
}
