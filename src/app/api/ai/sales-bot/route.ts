import { NextResponse } from "next/server";
import { callGeminiText, type GeminiMessage } from "@/lib/gemini";
import type { BotConfig } from "@/lib/bot-types";

type SalesStage = "discovery" | "pitch" | "objection" | "closing";

function classifyAndBuildFallback(
  message: string,
  config: BotConfig
): { reply: string; stage: SalesStage; suggestLeadCapture: boolean; unanswered?: boolean } {
  const q = message.toLowerCase();
  const isHi = config.language === "hinglish";
  const topProd = config.products[0];

  // Off-topic guard
  if (
    q.includes("cricket") ||
    q.includes("movie") ||
    q.includes("joke") ||
    q.includes("weather") ||
    q.includes("python") ||
    q.includes("politics") ||
    q.includes("recipe")
  ) {
    return {
      reply: isHi
        ? `Main ${config.businessName} ka AI Sales Assistant hoon — main sirf hamare offers, pricing aur aapke best option mein madad kar sakta hoon! Bataiye, aapko ${topProd?.name || "hamari service"} ke baare mein kya jaanna hai?`
        : `I'm ${config.businessName}'s AI Sales Assistant, focused on helping you choose the right offer and pricing. Would you like details on ${topProd?.name || "our services"}?`,
      stage: "discovery",
      suggestLeadCapture: false,
    };
  }

  // Address / Location / Timings / Open hours
  if (
    q.includes("timing") ||
    q.includes("time") ||
    q.includes("open") ||
    q.includes("close") ||
    q.includes("baje") ||
    q.includes("address") ||
    q.includes("location") ||
    q.includes("kahan") ||
    q.includes("where") ||
    q.includes("map")
  ) {
    const parts: string[] = [];
    if (config.address) parts.push(`📍 Address: ${config.address}`);
    if (config.timings) parts.push(`⏰ Timings: ${config.timings}`);
    if (parts.length > 0) {
      return {
        reply: isHi
          ? `${config.businessName} details:\n${parts.join("\n")}\n\nKya main aapki visit/call slot confirm kar doon? Apna Name & WhatsApp bhej dijiye!`
          : `${config.businessName} details:\n${parts.join("\n")}\n\nWould you like me to reserve a visit or callback slot?`,
        stage: "pitch",
        suggestLeadCapture: true,
      };
    }
  }

  // USP / Speciality
  if (q.includes("special") || q.includes("khaas") || q.includes("why you") || q.includes("best kyu")) {
    if (config.usp) {
      return {
        reply: isHi
          ? `${config.businessName} ki khaas baat: ${config.usp}\n${config.offerBanner ? `🎁 Current Offer: ${config.offerBanner}\n` : ""}Apna WhatsApp number share karein — exact details bhej deta hoon!`
          : `What makes ${config.businessName} stand out: ${config.usp}\n${config.offerBanner ? `🎁 Offer: ${config.offerBanner}\n` : ""}Share your WhatsApp below for instant details!`,
        stage: "pitch",
        suggestLeadCapture: true,
      };
    }
  }

  // Closing / Booking intent
  if (
    q.includes("book") ||
    q.includes("buy") ||
    q.includes("demo") ||
    q.includes("call") ||
    q.includes("whatsapp") ||
    q.includes("start") ||
    q.includes("order") ||
    q.includes("confirm") ||
    q.includes("contact") ||
    q.includes("number") ||
    q.includes("milna") ||
    q.includes("chahiye") ||
    q.includes("ready")
  ) {
    return {
      reply: isHi
        ? `Awesome decision! 🔥 ${config.offerBanner ? `${config.offerBanner} — ` : ""}Bas niche apna **Name & WhatsApp Number** share kar dijiye. Hamari team priority par confirm/slot lock kar degi — zero waiting!`
        : `Great choice! ${config.offerBanner ? `${config.offerBanner} — ` : ""}Share your **Name & WhatsApp Number** in the quick form below and we'll lock your booking / quote right away.`,
      stage: "closing",
      suggestLeadCapture: true,
    };
  }

  // Configured objections match
  for (const obj of config.objections) {
    const words = obj.trigger
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    if (words.some((w) => q.includes(w))) {
      return {
        reply: `${obj.response}${
          isHi
            ? " Aap chahein to apna WhatsApp number de dein — main exact plan & best discount bhejwa deta hoon!"
            : " Share your WhatsApp number below and I'll send the exact breakdown & best offer!"
        }`,
        stage: "objection",
        suggestLeadCapture: true,
      };
    }
  }

  // Generic price / loss / expensive objections
  if (
    q.includes("price") ||
    q.includes("mehenga") ||
    q.includes("zyada") ||
    q.includes("cost") ||
    q.includes("loss") ||
    q.includes("fayda") ||
    q.includes("budget") ||
    q.includes("rate")
  ) {
    const matched =
      config.products.find((p) => q.includes(p.name.toLowerCase().split(" ")[0])) || topProd;
    if (matched) {
      return {
        reply: isHi
          ? `${matched.name} sirf **₹${matched.price.toLocaleString("en-IN")} (${matched.billingLabel})** hai.\n• Fayda: ${matched.benefit}\n• Nahi lene par loss: ${matched.lossWithout}\n${config.offerBanner ? `🎁 Current Offer: ${config.offerBanner}\n` : ""}Kya main aapka quote / callback lock kar doon?`
          : `${matched.name} is **₹${matched.price.toLocaleString("en-IN")} (${matched.billingLabel})**.\n• Benefit: ${matched.benefit}\n• Cost of waiting: ${matched.lossWithout}\n${config.offerBanner ? `🎁 Offer: ${config.offerBanner}\n` : ""}Want me to lock a custom quote or callback for you?`,
        stage: "objection",
        suggestLeadCapture: true,
      };
    }
  }

  // Product match pitch
  const matchedProd = config.products.find((p) =>
    p.name
      .toLowerCase()
      .split(/\s+/)
      .some((w) => w.length >= 4 && q.includes(w))
  );
  if (matchedProd) {
    return {
      reply: isHi
        ? `**${matchedProd.name}** (₹${matchedProd.price.toLocaleString("en-IN")} ${matchedProd.billingLabel}) aapke liye best rahega!\n✅ Fayda: ${matchedProd.benefit}\n⚠️ Delay karne se loss: ${matchedProd.lossWithout}\n\nApna Name & WhatsApp number chhod dijiye — instant details & priority offer bhej denge!`
        : `**${matchedProd.name}** (₹${matchedProd.price.toLocaleString("en-IN")} ${matchedProd.billingLabel}) is a great fit!\n✅ Benefit: ${matchedProd.benefit}\n⚠️ Cost of delaying: ${matchedProd.lossWithout}\n\nShare your Name & WhatsApp below for instant booking/details!`,
      stage: "pitch",
      suggestLeadCapture: true,
    };
  }

  // Generic greetings → discovery catalog summary
  const wordCount = message.trim().split(/\s+/).length;
  const isGreeting = /^(hi|hii|hello|hey|namaste|menu|options|list|products|services|help)\b/i.test(
    message.trim()
  );
  if (isGreeting || wordCount <= 2) {
    const list = config.products
      .slice(0, 3)
      .map((p) => `• ${p.name} — ₹${p.price.toLocaleString("en-IN")} (${p.billingLabel})`)
      .join("\n");
    return {
      reply: isHi
        ? `${config.businessName} (${config.city}) mein aapka swagat hai! Hamare top options:\n${list}\n\nAapko kis cheez ki requirement hai? Main exact fayda aur best offer bata deta hoon!`
        : `Welcome to ${config.businessName} (${config.city})! Our popular options:\n${list}\n\nWhich one matches your goal? I can share exact benefits and today's offer.`,
      stage: "discovery",
      suggestLeadCapture: false,
    };
  }

  // STRICT ZERO-GUESSING HANDOFF for uncovered custom questions (self-learning!)
  return {
    reply: isHi
      ? `Is sawaal ka exact confirmation main galat guess nahi karna chahta! Hamare owner aapko 5 min mein WhatsApp par 100% sahi jawab de denge — niche apna Name & WhatsApp Number share kar dijiye!`
      : `I want to give you 100% accurate info instead of guessing! Share your Name & WhatsApp Number below and our team will confirm this exact detail in 5 minutes.`,
    stage: "closing",
    suggestLeadCapture: true,
    unanswered: true,
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: string;
      history?: Array<{ role: "user" | "bot"; text: string }>;
      config?: BotConfig;
    };

    const message = (body.message || "").trim();
    const config = body.config;
    if (!message || !config) {
      return NextResponse.json({ error: "Message and config are required" }, { status: 400 });
    }

    const fallback = classifyAndBuildFallback(message, config);

    const styleDesc =
      config.salesStyle === "urgency"
        ? "Create polite urgency around limited offers and encourage fast booking."
        : config.salesStyle === "roi_closer"
        ? "Focus strongly on ROI, numbers, and the exact loss the buyer suffers by delaying."
        : "Be warm, consultative, friendly, and helpful while guiding steadily toward closing.";

    const catalogText = config.products
      .map(
        (p) =>
          `- ${p.name}: ₹${p.price} (${p.billingLabel}) | Benefit: ${p.benefit} | Loss without buying: ${p.lossWithout}`
      )
      .join("\n");

    const objectionsText = config.objections
      .map((o) => `- If buyer says "${o.trigger}": ${o.response}`)
      .join("\n");

    const systemPrompt = `You are "${config.botName}", the dedicated 24×7 AI Sales Closer for "${config.businessName}" in ${config.city}.
Sales style: ${styleDesc}
Language: ${
      config.language === "hinglish"
        ? "Natural friendly Indian Hinglish (Roman script)."
        : "Clear, crisp professional English."
    }

STRICT RULES:
1. ONLY discuss and sell "${config.businessName}" products/services listed below. Politely refuse off-topic questions and pivot back to how you can help them.
2. STRICT ZERO-GUESSING RULE: ONLY quote prices, offers, timings, addresses, and policies explicitly listed below. NEVER invent fake rates, guarantees, or delivery timelines. If asked something not listed below, say our owner will confirm on WhatsApp within 5 minutes and ask for their Name & WhatsApp Number.
3. Highlight BOTH the benefit AND what the buyer loses if they delay (using the exact "Loss without buying" points).
4. Handle objections smoothly using the trained rebuttals below.
5. Keep replies concise (under 110 words), easy to read on mobile.

BUSINESS DETAILS:
- USP / Speciality: ${config.usp || "Trusted quality & responsive support"}
- Address: ${config.address || config.city || "Contact us for exact address"}
- Timings: ${config.timings || "Contact us for timings"}
- OFFER BANNER: ${config.offerBanner || "Ask for today's best offer."}

PRODUCTS:
${catalogText}

OBJECTION PLAYBOOK:
${objectionsText}`;

    const history: GeminiMessage[] = (body.history || [])
      .slice(-6)
      .filter((m) => m.text && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role === "bot" ? "model" : "user",
        text: m.text,
      }));

    const gemini = await callGeminiText({
      systemPrompt,
      userPrompt: message,
      history,
      maxOutputTokens: 280,
      temperature: 0.6,
    });

    if (gemini.ok && gemini.text) {
      return NextResponse.json({
        reply: gemini.text,
        stage: fallback.stage,
        suggestLeadCapture: fallback.suggestLeadCapture || /whatsapp|name|number|book|demo/i.test(gemini.text),
        unanswered: Boolean(fallback.unanswered),
        engine: "gemini",
      });
    }

    return NextResponse.json({
      reply: fallback.reply,
      stage: fallback.stage,
      suggestLeadCapture: fallback.suggestLeadCapture,
      unanswered: Boolean(fallback.unanswered),
      engine: "smart-local",
    });
  } catch {
    return NextResponse.json({ error: "Failed to run AI Sales Bot" }, { status: 500 });
  }
}
