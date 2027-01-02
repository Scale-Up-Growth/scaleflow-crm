import { NextResponse } from "next/server";
import { callGeminiText } from "@/lib/gemini";
import type { BotConfig } from "@/lib/bot-types";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge") || "";
  const expected = process.env.META_IG_VERIFY_TOKEN || "scaleflow_ig_bot_2026";

  if (mode === "subscribe" && token === expected) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      eventType?: "comment" | "dm";
      username?: string;
      commentText?: string;
      text?: string;
      config?: BotConfig;
    };

    const eventType = body.eventType || "comment";
    const username = (body.username || "@rahul_jaipur").trim();
    const rawText = (body.commentText || body.text || "").trim();
    const config = body.config;

    if (!rawText) {
      return NextResponse.json({ ok: false, error: "Text is required" }, { status: 400 });
    }

    const upper = rawText.toUpperCase();
    const triggers = config?.instagramTriggers || [];
    const matched = triggers.find((t) => upper.includes(t.keyword.trim().toUpperCase()));
    const prod = config?.products?.[0];
    const biz = config?.businessName || "ScaleFlow";

    const publicCommentReply = matched
      ? matched.commentReply.replace(/\{username\}/g, username)
      : `Hey ${username}! Details & today's offer aapke DM mein bhej diya hai — please check! 📩`;

    const fallbackDm = matched
      ? `${matched.dmOpening}${
          prod
            ? `\n\n• ${prod.name}: ₹${prod.price.toLocaleString("en-IN")} (${prod.billingLabel})\n• Fayda: ${prod.benefit}\n• Delay loss: ${prod.lossWithout}`
            : ""
        }\n\nApna WhatsApp number share karein — instant quote & best discount lock kar dete hain!`
      : `Hi ${username}! ${biz} se message kar raha hoon. "${rawText}" ke baare mein best plan aur offer share karoon? Apna WhatsApp no. bhej dijiye!`;

    let dmCloserReply = fallbackDm;
    let engine: "gemini" | "smart-local" = "smart-local";

    const gemini = await callGeminiText({
      systemPrompt: `You are ${biz}'s 24×7 Instagram DM Sales Closer.
Write a short, friendly Hinglish DM (under 80 words, max 2 emojis).
Acknowledge the follower's ${eventType}, pitch the main offer with benefit + cost-of-delay, and ask for their WhatsApp number to lock today's discount.
Offer: ${config?.offerBanner || "Limited time offer"}
Main product: ${prod ? `${prod.name} ₹${prod.price} | Benefit: ${prod.benefit} | Loss: ${prod.lossWithout}` : "Custom business offer"}`,
      userPrompt: `Follower ${username} sent this Instagram ${eventType}: "${rawText}"`,
      maxOutputTokens: 200,
      temperature: 0.65,
    });
    if (gemini.ok && gemini.text) {
      dmCloserReply = gemini.text;
      engine = "gemini";
    }

    return NextResponse.json({
      ok: true,
      eventType,
      username,
      matchedKeyword: matched?.keyword || null,
      publicCommentReply: eventType === "comment" ? publicCommentReply : null,
      dmCloserReply,
      engine,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "instagram_webhook_error" }, { status: 500 });
  }
}
