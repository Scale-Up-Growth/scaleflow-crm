import { NextResponse } from "next/server";
import { callGeminiText } from "@/lib/gemini";
import type { BotConfig } from "@/lib/bot-types";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge") || "";
  const expected = process.env.META_WA_VERIFY_TOKEN || "scaleflow_wa_bot_2026";

  if (mode === "subscribe" && token === expected) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      // Simulator / direct format
      from?: string;
      text?: string;
      config?: BotConfig;
      whatsappAccessToken?: string;
      whatsappPhoneNumberId?: string;
      // Native Meta WhatsApp Cloud API format
      entry?: Array<{
        changes?: Array<{
          value?: {
            messages?: Array<{ from?: string; text?: { body?: string } }>;
            metadata?: { phone_number_id?: string };
          };
        }>;
      }>;
    };

    const metaMsg = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    const from = (metaMsg?.from || body.from || "919876543210").trim();
    const incomingText = (metaMsg?.text?.body || body.text || "").trim();
    const config = body.config;

    if (!incomingText) {
      return NextResponse.json({ ok: true, skipped: true, reason: "no_text_message" });
    }

    const biz = config?.businessName || "ScaleFlow Business";
    const prod = config?.products?.[0];
    const fallbackReply = prod
      ? `Namaste! ${biz} mein swagat hai. *${prod.name}* sirf ₹${prod.price.toLocaleString("en-IN")} (${prod.billingLabel}) hai.\n✅ Fayda: ${prod.benefit}\n⚠️ Delay loss: ${prod.lossWithout}\n${config?.offerBanner ? `🎁 ${config.offerBanner}\n` : ""}Kya main aapka slot/quote lock kar doon? Reply *YES* ya apna naam batayein!`
      : `Namaste! ${biz} mein swagat hai. Aapki enquiry mili: "${incomingText}". Exact quote aur offer ke liye apna naam & requirement reply karein!`;

    let reply = fallbackReply;
    let engine: "gemini" | "smart-local" = "smart-local";

    const gemini = await callGeminiText({
      systemPrompt: `You are ${biz}'s 24×7 WhatsApp AI Sales Closer.
Write crisp WhatsApp-style replies (under 85 words, max 2 emojis, Hinglish unless asked in English).
Always highlight: benefit, what they lose by delaying, and ask them to reply YES or share their name to lock today's offer.
Offer: ${config?.offerBanner || "Ask for best offer"}
Top product: ${prod ? `${prod.name} ₹${prod.price} (${prod.billingLabel}) | Benefit: ${prod.benefit} | Loss: ${prod.lossWithout}` : "Custom business offer"}`,
      userPrompt: `Incoming WhatsApp message from customer: "${incomingText}"`,
      maxOutputTokens: 200,
      temperature: 0.6,
    });
    if (gemini.ok && gemini.text) {
      reply = gemini.text;
      engine = "gemini";
    }

    const accessToken = (body.whatsappAccessToken || process.env.WHATSAPP_CLOUD_TOKEN || "").trim();
    const phoneId = (
      body.whatsappPhoneNumberId ||
      body.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id ||
      process.env.WHATSAPP_PHONE_NUMBER_ID ||
      ""
    ).trim();

    if (accessToken && phoneId) {
      const metaRes = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: from,
          type: "text",
          text: { body: reply },
        }),
      });
      return NextResponse.json({
        ok: metaRes.ok,
        mode: "live",
        from,
        incomingText,
        reply,
        engine,
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "sandbox",
      from,
      incomingText,
      reply,
      engine,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "webhook_error" }, { status: 500 });
  }
}
