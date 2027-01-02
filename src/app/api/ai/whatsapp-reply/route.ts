import { NextResponse } from "next/server";
import { callGeminiText } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      leadName?: string;
      company?: string;
      city?: string;
      stage?: string;
      value?: number;
      notes?: string;
      tone?: "polite" | "value" | "urgent";
      lang?: "hinglish" | "english";
      brandName?: string;
    };

    const leadName = (body.leadName || "Sir/Ma'am").trim();
    const company = (body.company || "").trim();
    const city = (body.city || "").trim();
    const stage = (body.stage || "New Lead").trim();
    const value = Number(body.value) || 0;
    const notes = (body.notes || "").trim();
    const tone = body.tone || "polite";
    const lang = body.lang || "hinglish";
    const brandName = (body.brandName || "ScaleFlow").trim();

    const toneGuide =
      tone === "urgent"
        ? "create gentle urgency with a clear time-bound next step (call/demo slot today)"
        : tone === "value"
        ? "highlight clear ROI, time/money saved, and what they lose by delaying"
        : "be warm, polite, conversational, and low-pressure with an easy reply question";

    const systemPrompt = `You write high-converting WhatsApp sales follow-up messages for Indian businesses representing "${brandName}".
Rules:
- Output ONLY the final WhatsApp message text (no quotes, no explanations, no headings).
- Under 65 words. Easy to read on mobile with 1-2 short line breaks.
- Language: ${lang === "hinglish" ? "Natural Indian Hinglish (Roman script)" : "Crisp professional English"}.
- Tone: ${toneGuide}.
- Use max 2 tasteful emojis.`;

    const userPrompt = `Write a WhatsApp follow-up for:
Name: ${leadName}
Company: ${company || "N/A"}
City: ${city || "N/A"}
Stage: ${stage}
Deal Value: ₹${value.toLocaleString("en-IN")}
Notes: ${notes || "General enquiry"}`;

    const gemini = await callGeminiText({
      systemPrompt,
      userPrompt,
      maxOutputTokens: 180,
      temperature: 0.65,
    });

    if (gemini.ok && gemini.text) {
      return NextResponse.json({
        ok: true,
        message: gemini.text.replace(/^["']|["']$/g, "").trim(),
        engine: "gemini",
      });
    }

    return NextResponse.json({ ok: false, fallback: true, engine: "smart-local" });
  } catch {
    return NextResponse.json({ ok: false, fallback: true, engine: "smart-local" });
  }
}
