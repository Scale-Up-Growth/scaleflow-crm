import { NextResponse } from "next/server";
import { callGeminiText } from "@/lib/gemini";

interface WizardInput {
  businessName?: string;
  city?: string;
  whatsappNumber?: string;
  productsAndRates?: string;
  usp?: string;
  currentOffer?: string;
  commonDoubts?: string;
  addressTimings?: string;
}

interface ScannedProduct {
  id: string;
  name: string;
  price: number;
  billingLabel: string;
  benefit: string;
  lossWithout: string;
}

interface ScannedObjection {
  id: string;
  trigger: string;
  response: string;
}

interface ScannedBrain {
  businessName?: string;
  city?: string;
  whatsappNumber?: string;
  address?: string;
  timings?: string;
  usp?: string;
  websiteUrl?: string;
  offerBanner?: string;
  welcomeMessage?: string;
  products: ScannedProduct[];
  objections: ScannedObjection[];
}

function isSafePublicUrl(rawUrl: string): { ok: boolean; url?: URL; reason?: string } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, reason: "Only http:// or https:// URLs are allowed." };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "[::1]" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return { ok: false, reason: "Private or local network URLs are blocked for security." };
    }
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
      return { ok: false, reason: "Private network URLs are blocked for security." };
    }
    return { ok: true, url: parsed };
  } catch {
    return { ok: false, reason: "Invalid website URL format." };
  }
}

function stripHtmlToText(html: string): { title: string; description: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i
  );
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#8377;|&rupee;/gi, "₹")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();

  return {
    title: (titleMatch?.[1] || "").replace(/\s+/g, " ").trim(),
    description: (descMatch?.[1] || "").replace(/\s+/g, " ").trim(),
    text: cleaned.slice(0, 6000),
  };
}

function parseProductsFromText(raw: string, uspFallback: string): ScannedProduct[] {
  const lines = raw
    .split(/[\n,;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3);

  const items: ScannedProduct[] = [];
  for (const line of lines) {
    // Match optional ₹ / Rs / INR followed by number
    const priceMatch = line.match(/(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})+|\d{2,7})/i);
    if (!priceMatch && lines.length > 3) continue;
    const rawNum = priceMatch ? Number(priceMatch[1].replace(/,/g, "")) : 0;
    const namePart = line
      .replace(/(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})+|\d{2,7})/gi, "")
      .replace(/[-–:|/]+\s*$/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!namePart || namePart.length < 2) continue;

    const lower = line.toLowerCase();
    const billingLabel = lower.includes("month") || lower.includes("/mo")
      ? "per month"
      : lower.includes("year") || lower.includes("/yr")
      ? "per year"
      : lower.includes("night")
      ? "per night"
      : lower.includes("session")
      ? "per session"
      : lower.includes("kg")
      ? "per kg"
      : "starting price";

    items.push({
      id: `bp-scan-${items.length + 1}`,
      name: namePart.slice(0, 60),
      price: rawNum,
      billingLabel,
      benefit: uspFallback || "Trusted quality, transparent pricing & fast service.",
      lossWithout: "Delaying may cause missed slot / higher regular price later.",
    });
    if (items.length >= 10) break;
  }
  return items;
}

function parseObjectionsFromText(raw: string, usp: string, offer: string): ScannedObjection[] {
  const base: ScannedObjection[] = [
    {
      id: "bo-scan-price",
      trigger: "price zyada mehenga budget rate cost",
      response: `${usp || "Quality & transparent service"} ke saath best value milti hai${
        offer ? ` — aur abhi ${offer} active hai!` : "!"
      }`,
    },
    {
      id: "bo-scan-delay",
      trigger: "soch ke baad me later",
      response:
        "Zaroor sochiye! Bas Apna WhatsApp number share kar dein taaki main exact rate card & aaj ka offer hold kar doon.",
    },
  ];
  const extraLines = raw
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 4);

  extraLines.slice(0, 4).forEach((line, idx) => {
    const parts = line.split(/[:\-–=]/);
    if (parts.length >= 2) {
      base.push({
        id: `bo-scan-${idx + 1}`,
        trigger: parts[0].trim(),
        response: parts.slice(1).join(" - ").trim(),
      });
    } else {
      base.push({
        id: `bo-scan-${idx + 1}`,
        trigger: line,
        response: `Good question! ${usp || "Hamari team"} iske baare mein exact confirmation WhatsApp par 5 min mein de degi — apna number share karein!`,
      });
    }
  });
  return base;
}

function splitAddressAndTimings(raw: string): { address: string; timings: string } {
  const parts = raw
    .split(/[\n|;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  let address = "";
  let timings = "";
  for (const p of parts) {
    if (/am|pm|open|time|timing|mon|sun|24x7|24\*7|baje|subah|raat|daily/i.test(p)) {
      timings = timings ? `${timings}, ${p}` : p;
    } else {
      address = address ? `${address}, ${p}` : p;
    }
  }
  if (!address && !timings && raw.trim()) {
    address = raw.trim();
  }
  return { address, timings };
}

function tryParseJson(text: string): Record<string, unknown> | null {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      mode?: "wizard" | "url" | "text";
      url?: string;
      rawText?: string;
      wizard?: WizardInput;
    };

    const mode = body.mode || "wizard";
    let sourceText = "";
    let websiteUrl = "";
    let fallbackBizName = "";
    let fallbackCity = "";
    let fallbackWa = "";
    let fallbackOffer = "";
    let fallbackUsp = "";
    let fallbackAddress = "";
    let fallbackTimings = "";
    let fallbackDoubts = "";

    if (mode === "url") {
      const check = isSafePublicUrl(body.url || "");
      if (!check.ok || !check.url) {
        return NextResponse.json({ ok: false, error: check.reason || "Invalid URL" }, { status: 400 });
      }
      websiteUrl = check.url.toString();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      try {
        const res = await fetch(websiteUrl, {
          signal: ctrl.signal,
          headers: { "User-Agent": "ScaleFlowBusinessScanner/1.0 (+https://scaleflow.in)" },
        });
        clearTimeout(timer);
        if (!res.ok) {
          return NextResponse.json(
            { ok: false, error: `Website returned HTTP ${res.status}. Try pasting your text instead.` },
            { status: 400 }
          );
        }
        const html = await res.text();
        const extracted = stripHtmlToText(html);
        fallbackBizName = extracted.title.split(/[|\-–]/)[0]?.trim() || check.url.hostname;
        fallbackUsp = extracted.description;
        sourceText = `TITLE: ${extracted.title}\nMETA: ${extracted.description}\nBODY:\n${extracted.text}`;
      } catch {
        clearTimeout(timer);
        return NextResponse.json(
          { ok: false, error: "Could not reach website (timeout/blocked). Use the 5-Question Wizard or Paste text." },
          { status: 400 }
        );
      }
    } else if (mode === "text") {
      sourceText = (body.rawText || "").trim();
      if (sourceText.length < 10) {
        return NextResponse.json(
          { ok: false, error: "Please speak or paste at least 1-2 lines about your business." },
          { status: 400 }
        );
      }
    } else {
      const w = body.wizard || {};
      fallbackBizName = (w.businessName || "").trim();
      fallbackCity = (w.city || "").trim();
      fallbackWa = (w.whatsappNumber || "").trim();
      fallbackUsp = (w.usp || "").trim();
      fallbackOffer = (w.currentOffer || "").trim();
      fallbackDoubts = (w.commonDoubts || "").trim();
      const split = splitAddressAndTimings(w.addressTimings || "");
      fallbackAddress = split.address;
      fallbackTimings = split.timings;
      sourceText = `BUSINESS: ${fallbackBizName}\nCITY: ${fallbackCity}\nWHATSAPP: ${fallbackWa}\nPRODUCTS & RATES:\n${w.productsAndRates || ""}\nUSP / SPECIALITY: ${fallbackUsp}\nCURRENT OFFER: ${fallbackOffer}\nCOMMON DOUBTS: ${fallbackDoubts}\nADDRESS & TIMINGS: ${w.addressTimings || ""}`;
    }

    // Attempt Gemini structured JSON extraction first
    const gemini = await callGeminiText({
      systemPrompt: `You extract a business's structured AI Sales Brain from raw website text, Hinglish voice notes, or a 5-question wizard.
STRICT RULES:
- Return ONLY valid JSON (no markdown, no explanation).
- NEVER invent fake prices or promises not supported by the source text (use 0 if price is unknown).
- Use friendly Hinglish/English suited to Indian customers.
Required JSON schema:
{
  "businessName": "string",
  "city": "string",
  "address": "string",
  "timings": "string",
  "usp": "string",
  "offerBanner": "string",
  "welcomeMessage": "string (short warm greeting mentioning businessName)",
  "products": [{ "name": "string", "price": 0, "billingLabel": "string", "benefit": "string", "lossWithout": "string" }],
  "objections": [{ "trigger": "keywords string", "response": "short helpful closer reply" }]
}`,
      userPrompt: sourceText.slice(0, 6000),
      maxOutputTokens: 700,
      temperature: 0.25,
    });

    if (gemini.ok && gemini.text) {
      const parsed = tryParseJson(gemini.text);
      if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
        const products: ScannedProduct[] = (parsed.products as Array<Record<string, unknown>>)
          .slice(0, 12)
          .map((p, idx) => ({
            id: `bp-ai-${idx + 1}`,
            name: String(p.name || `Offer ${idx + 1}`).slice(0, 70),
            price: Number(p.price) || 0,
            billingLabel: String(p.billingLabel || "starting price"),
            benefit: String(p.benefit || fallbackUsp || "Trusted quality & fast service."),
            lossWithout: String(
              p.lossWithout || "Delaying may mean missing today's offer or preferred slot."
            ),
          }));

        const objections: ScannedObjection[] = Array.isArray(parsed.objections)
          ? (parsed.objections as Array<Record<string, unknown>>).slice(0, 8).map((o, idx) => ({
              id: `bo-ai-${idx + 1}`,
              trigger: String(o.trigger || "price zyada"),
              response: String(o.response || "Share your WhatsApp for exact details & best offer!"),
            }))
          : parseObjectionsFromText(fallbackDoubts, fallbackUsp, fallbackOffer);

        const brain: ScannedBrain = {
          businessName: String(parsed.businessName || fallbackBizName || "My Business"),
          city: String(parsed.city || fallbackCity || ""),
          whatsappNumber: fallbackWa || undefined,
          address: String(parsed.address || fallbackAddress || ""),
          timings: String(parsed.timings || fallbackTimings || ""),
          usp: String(parsed.usp || fallbackUsp || ""),
          websiteUrl: websiteUrl || undefined,
          offerBanner: String(parsed.offerBanner || fallbackOffer || ""),
          welcomeMessage: String(
            parsed.welcomeMessage ||
              `Namaste! ${String(parsed.businessName || fallbackBizName || "Our team")} mein aapka swagat hai. Rates, offers aur booking details ke liye poochiye!`
          ),
          products,
          objections,
        };
        return NextResponse.json({ ok: true, engine: "gemini", brain });
      }
    }

    // Rock-solid deterministic fallback (works with ₹0 Gemini cost!)
    const rawForProducts =
      mode === "wizard" ? body.wizard?.productsAndRates || "" : sourceText;
    const products = parseProductsFromText(rawForProducts, fallbackUsp);
    const bizName =
      fallbackBizName ||
      sourceText.match(/(?:mera|my|welcome to|business[:\s]+)\s*([A-Z][a-zA-Z0-9 &]{2,32})/i)?.[1]?.trim() ||
      "My Business";

    const brain: ScannedBrain = {
      businessName: bizName,
      city: fallbackCity,
      whatsappNumber: fallbackWa || undefined,
      address: fallbackAddress,
      timings: fallbackTimings,
      usp: fallbackUsp || "Transparent pricing, quality service & fast customer support.",
      websiteUrl: websiteUrl || undefined,
      offerBanner: fallbackOffer || "Ask today for our best direct booking offer!",
      welcomeMessage: `Namaste! Main ${bizName}${fallbackCity ? ` (${fallbackCity})` : ""} ka 24×7 AI Sales Assistant hoon. Exact rates, offers, timing ya booking ke liye poochiye!`,
      products:
        products.length > 0
          ? products
          : [
              {
                id: "bp-scan-1",
                name: "Signature Service / Package",
                price: 0,
                billingLabel: "ask for quote",
                benefit: fallbackUsp || "Tailored to your exact business requirement.",
                lossWithout: "Share your requirement so we lock the best rate today.",
              },
            ],
      objections: parseObjectionsFromText(fallbackDoubts, fallbackUsp, fallbackOffer),
    };

    return NextResponse.json({ ok: true, engine: "smart-local", brain });
  } catch {
    return NextResponse.json({ ok: false, error: "scan_failed" }, { status: 500 });
  }
}
