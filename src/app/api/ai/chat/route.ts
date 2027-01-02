import { NextResponse } from "next/server";
import { callGeminiText, type GeminiMessage } from "@/lib/gemini";
import { generateAiAssistantReply } from "@/lib/product-guides";
import type { PricingPlan, ProductItem } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: string;
      history?: Array<{ role: "user" | "bot"; text: string }>;
      pathname?: string;
      lang?: "hinglish" | "en";
      brandName?: string;
      products?: ProductItem[];
      plans?: PricingPlan[];
    };

    const message = (body.message || "").trim();
    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const lang = body.lang === "en" ? "en" : "hinglish";
    const pathname = body.pathname || "/";
    const brandName = (body.brandName || "ScaleFlow").trim();
    const products = Array.isArray(body.products) ? body.products : [];
    const plans = Array.isArray(body.plans) ? body.plans : [];

    // Compute smart fallback actions & structured backup upfront
    const fallback = generateAiAssistantReply(message, pathname, lang, products, plans);

    const productCatalog = products
      .filter((p) => p.status !== "hidden")
      .map((p) => {
        const pPlans = plans.filter((pl) => pl.productId === p.id);
        const startAnnual = pPlans[0]?.annualPrice || 14999;
        const monthlyEq = Math.round(startAnnual / 12);
        return `- ${p.name} (/${p.slug}, status: ${p.status}): ${p.tagline} Starts ~₹${monthlyEq}/mo (billed annually ₹${startAnnual}/yr + 18% GST, Unlimited users).`;
      })
      .join("\n");

    const systemPrompt = `You are the official 24×7 AI Sales Closer & Onboarding Coach for "${brandName}" (an Indian MSME AI-Powered Business Software Suite).

STRICT RULES (NEVER BREAK):
1. You ONLY sell, explain, recommend, and guide users about "${brandName}" products, Indian MSME business growth, ROI, and onboarding setup.
2. If the user asks ANYTHING off-topic (cricket, movies, jokes, weather, coding homework, politics, recipes, general trivia), politely refuse in 1 sentence and immediately pivot back to how "${brandName}" saves them money/time and grows sales.
3. Act like a consultative top-1% Indian sales closer (warm, trustworthy, never pushy/spammy):
   - Always connect the user's situation to: (a) What they LOSE every month WITHOUT software (missed leads, ₹25k–₹35k extra sales rep salary, per-seat Zoho taxes, galla leakage, OTA commission, proxy attendance), (b) Exact benefit of the right "${brandName}" product, (c) Zero-risk CTA: **7-Day Free Trial (No Credit Card Required)** + coupon **LAUNCH20** (20% OFF Growth annual plan).
4. Language: Reply strictly in ${
      lang === "hinglish"
        ? "natural, crisp, friendly Indian Hinglish (Roman script, easy for MSME owners)."
        : "clear, friendly, crisp professional English."
    }
5. Keep replies SHORT & punchy (under 135 words), scannable with short bullet lines if helpful. Do NOT invent fake prices or features not listed below.

PRODUCT CATALOG (All plans include UNLIMITED TEAM USERS, zero per-seat tax, GST Invoice, 7-Day Free Trial without credit card):
${productCatalog}

Current page user is viewing: ${pathname}`;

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
      maxOutputTokens: 320,
      temperature: 0.55,
    });

    if (gemini.ok && gemini.text) {
      return NextResponse.json({
        reply: gemini.text,
        actions: fallback.actions,
        engine: "gemini",
        model: gemini.model,
      });
    }

    return NextResponse.json({
      reply: fallback.answer,
      steps: fallback.steps,
      actions: fallback.actions,
      engine: "smart-local",
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate reply" }, { status: 500 });
  }
}
