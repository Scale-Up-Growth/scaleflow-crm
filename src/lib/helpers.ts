import type { Lead, LeadStage, Quotation, TeamMember } from "./types";

export const LEAD_STAGES: LeadStage[] = [
  "New Lead",
  "Contacted",
  "Demo",
  "Quotation Sent",
  "Negotiation",
  "Won",
  "Lost",
];

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString("en-IN")}`;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function getIstDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function isToday(iso: string): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return getIstDateKey(d) === getIstDateKey(new Date());
}

export function isOverdue(iso: string, stage: LeadStage): boolean {
  if (!iso || stage === "Won" || stage === "Lost") return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return getIstDateKey(d) < getIstDateKey(new Date());
}

export function daysSince(iso: string): number {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24)));
}

export function formatShortDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
}

export function formatDateTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export function computeLeadScore(lead: Lead): {
  score: number;
  tier: "Hot" | "Warm" | "Cold";
  reason: string;
} {
  let score = 20;
  const reasons: string[] = [];

  if (lead.stage === "Won") return { score: 100, tier: "Hot", reason: "Deal closed" };
  if (lead.stage === "Lost") return { score: 0, tier: "Cold", reason: "Closed lost" };

  if (lead.stage === "Negotiation") {
    score += 45;
    reasons.push("in negotiation");
  } else if (lead.stage === "Quotation Sent") {
    score += 35;
    reasons.push("quote sent");
  } else if (lead.stage === "Demo") {
    score += 25;
    reasons.push("demo stage");
  } else if (lead.stage === "Contacted") {
    score += 15;
  } else {
    score += 10;
  }

  if (lead.value >= 250000) {
    score += 20;
    reasons.push("high deal value");
  } else if (lead.value >= 100000) {
    score += 12;
  }

  if (lead.source === "IndiaMART" || lead.source === "WhatsApp" || lead.source === "Voice AI") {
    score += 10;
    reasons.push("high-intent source");
  }

  if (isOverdue(lead.nextFollowUp, lead.stage)) {
    score -= 10;
    reasons.push("follow-up overdue");
  } else if (isToday(lead.nextFollowUp)) {
    score += 8;
    reasons.push("due today");
  }

  const clamped = Math.max(5, Math.min(99, score));
  const tier = clamped >= 70 ? "Hot" : clamped >= 45 ? "Warm" : "Cold";
  return {
    score: clamped,
    tier,
    reason: reasons.length > 0 ? reasons.join(" · ") : "active enquiry",
  };
}

export interface ParsedVoiceLead {
  name: string;
  company: string;
  phone: string;
  email: string;
  city: string;
  value: number;
  nextFollowUp: string;
  stage: LeadStage;
  notes: string;
}

export interface WhatsAppQuickTemplate {
  id: string;
  label: string;
  hinglish: string;
  english: string;
}

export const WHATSAPP_QUICK_TEMPLATES: WhatsAppQuickTemplate[] = [
  {
    id: "welcome",
    label: "Instant Welcome",
    hinglish:
      "Namaste {name} ji! {brand} se baat kar raha hoon. Aapki enquiry mili hai — aapka requirement samajhne ke liye kya aaj 5 min call kar sakte hain?",
    english:
      "Hello {name}, thank you for contacting {brand}. We received your enquiry — would today be a good time for a quick 5-minute call?",
  },
  {
    id: "missed_call",
    label: "Missed Call Follow-up",
    hinglish:
      "Hi {name} ji, humne aapko abhi call kiya tha par connect nahi ho paya. Jab aap free hon toh bas reply kar dein ya call back time bata dein!",
    english:
      "Hi {name}, we tried reaching you a moment ago regarding your enquiry with {brand}. Please let us know a convenient time to call you back.",
  },
  {
    id: "quote_followup",
    label: "Quotation Check-in",
    hinglish:
      "Namaste {name} ji! Aapko {value} ka quotation share kiya tha. Koi doubt, modification ya delivery timeline sawal ho toh bataiye — main turant help karta hoon!",
    english:
      "Hello {name}, checking in on the quotation ({value}) sent by {brand}. Happy to clarify pricing, customization, or delivery timelines anytime.",
  },
  {
    id: "gentle_reminder",
    label: "Gentle Reminder",
    hinglish:
      "Hi {name} ji, bas ek friendly reminder tha aapke requirement ({value}) ke baare mein. Kya hum is week next step plan karein?",
    english:
      "Hi {name}, sending a quick friendly reminder regarding your requirement ({value}). Should we plan the next step this week?",
  },
  {
    id: "closing",
    label: "Payment / Closing",
    hinglish:
      "Great news {name} ji! Aapka slot/order ({value}) ready hai. Final confirmation aur GST invoice ke liye bas 'CONFIRM' reply kar dein!",
    english:
      "Hi {name}, everything is set for your order ({value}) with {brand}. Reply 'CONFIRM' and we will share the GST invoice and onboarding details right away.",
  },
];

export function fillWhatsAppTemplate(
  template: WhatsAppQuickTemplate,
  lead: Lead,
  lang: "hinglish" | "english",
  brandName: string
): string {
  const firstName = lead.name.split(" ")[0] || "Sir/Ma'am";
  const raw = lang === "hinglish" ? template.hinglish : template.english;
  return raw
    .replaceAll("{name}", firstName)
    .replaceAll("{brand}", brandName)
    .replaceAll("{value}", lead.value > 0 ? formatINR(lead.value) : "your proposal")
    .replaceAll("{company}", lead.company || "");
}

const INDIAN_CITIES = [
  "Mumbai",
  "Delhi",
  "Gurugram",
  "Gurgaon",
  "Noida",
  "Bengaluru",
  "Bangalore",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Pune",
  "Ahmedabad",
  "Surat",
  "Jaipur",
  "Lucknow",
  "Indore",
  "Chandigarh",
  "Amritsar",
  "Raipur",
  "Bhopal",
  "Nagpur",
  "Kanpur",
  "Patna",
  "Coimbatore",
  "Kochi",
  "Udaipur",
  "Jodhpur",
  "Vadodara",
  "Rajkot",
  "Ludhiana",
];

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function parseHinglishVoiceLead(rawText: string): ParsedVoiceLead {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // Phone
  const phoneMatch = text.match(/(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5}|[6-9]\d{9})/);
  const phone = phoneMatch ? phoneMatch[1].replace(/\D/g, "") : "";

  // Email
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0].toLowerCase() : "";

  // Company heuristic (handles "Pvt Ltd", "Enterprises", "Traders", "Company: X", etc.)
  let company = "";
  const labeledComp = text.match(/(?:company|firm|business|org)\s*[:=-]\s*([^\n,;]+)/i);
  if (labeledComp) {
    company = labeledComp[1].trim();
  } else {
    const suffixMatch = text.match(
      /([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,3}\s+(?:Pvt\.?\s*Ltd\.?|LLP|Enterprises|Traders|Developers|Builders|Hotels?|Resorts?|Studio|Clinic|Kitchens|Interiors|Appliances|Agency|Solutions|Industries|Exports|Foods|Mart))/i
    );
    if (suffixMatch) company = suffixMatch[1].trim();
  }

  // Value: supports "2 lakh", "1.5 L", "50k", "75 hazar", "1 crore", "50000"
  let value = 0;
  const croreMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:crore|cr)\b/);
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|lacs|lakhs|l)\b/);
  const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:k|hazar|hazaar|thousand)\b/);
  const rawRsMatch = lower.match(/(?:rs\.?|inr|₹)\s*(\d[\d,]*)/);
  if (croreMatch) {
    value = Math.round(parseFloat(croreMatch[1]) * 10000000);
  } else if (lakhMatch) {
    value = Math.round(parseFloat(lakhMatch[1]) * 100000);
  } else if (kMatch) {
    value = Math.round(parseFloat(kMatch[1]) * 1000);
  } else if (rawRsMatch) {
    value = parseInt(rawRsMatch[1].replace(/,/g, ""), 10) || 0;
  }

  // City
  let city = "";
  for (const c of INDIAN_CITIES) {
    if (new RegExp(`\\b${c}\\b`, "i").test(text)) {
      city = c === "Gurgaon" ? "Gurugram" : c === "Bangalore" ? "Bengaluru" : c;
      break;
    }
  }

  // Follow-up date & time
  const target = new Date();
  if (/\b(parso|day after)\b/i.test(lower)) {
    target.setDate(target.getDate() + 2);
  } else if (/\b(kal|tomorrow)\b/i.test(lower)) {
    target.setDate(target.getDate() + 1);
  } else if (/\b(aaj|today)\b/i.test(lower)) {
    // keep today
  } else {
    target.setDate(target.getDate() + 1);
  }

  let hour = 11;
  let minute = 0;
  const timeMatch = lower.match(/(\d{1,2})(?::(\d{2}))?\s*(baje|am|pm)\b/);
  if (timeMatch) {
    let h = parseInt(timeMatch[1], 10);
    const m = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const suffix = timeMatch[3];
    if (suffix === "pm" && h < 12) h += 12;
    if (suffix === "am" && h === 12) h = 0;
    if (suffix === "baje" && h >= 1 && h <= 7) h += 12; // assume afternoon/evening in business hours
    hour = Math.min(23, Math.max(0, h));
    minute = Math.min(59, Math.max(0, m));
  } else if (/\b(shaam|evening)\b/i.test(lower)) {
    hour = 17;
  } else if (/\b(subah|morning)\b/i.test(lower)) {
    hour = 10;
  } else if (/\b(dopahar|afternoon)\b/i.test(lower)) {
    hour = 14;
  }

  const nextFollowUp = `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(
    target.getDate()
  )}T${pad2(hour)}:${pad2(minute)}`;

  // Name: grab first phrase before comma, "from", "se", "phone", or digits
  let name = "New Voice Lead";
  const cleanedStart = text
    .replace(/^(add lead|new lead|lead add karo|save lead|save karo|naam)\s*[:,-]?\s*/i, "")
    .trim();
  const firstSegment = cleanedStart.split(/[,.\n]|(?:\s+(?:from|se|phone|number|ka|ke|ki)\s+)/i)[0];
  if (firstSegment && firstSegment.trim().length >= 2) {
    const words = firstSegment
      .trim()
      .split(/\s+/)
      .slice(0, 3)
      .filter((w) => !/^\d+$/.test(w));
    if (words.length > 0) {
      name = words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }
  }

  // Stage detection
  let stage: LeadStage = "New Lead";
  if (/\b(quote|quotation|estimate)\b/i.test(lower)) stage = "Quotation Sent";
  else if (/\b(demo|meeting|visit)\b/i.test(lower)) stage = "Demo";
  else if (/\b(negotiate|negotiation|discount|final)\b/i.test(lower)) stage = "Negotiation";

  return {
    name,
    company,
    phone,
    email,
    city,
    value,
    nextFollowUp,
    stage,
    notes: text,
  };
}

export function generateWhatsAppReply(
  lead: Lead,
  tone: "polite" | "value" | "urgent",
  lang: "hinglish" | "english",
  brandName: string
): string {
  const firstName = lead.name.split(" ")[0] || "Sir/Ma'am";
  const valText = lead.value > 0 ? ` (${formatINR(lead.value)})` : "";

  if (lang === "hinglish") {
    if (tone === "polite") {
      return `Namaste ${firstName} ji! ${brandName} se baat kar raha hoon. Aapki enquiry${valText} ke regarding ek quick follow-up tha — kya aaj 5 minute call par discuss karna convenient rahega?`;
    }
    if (tone === "value") {
      return `Hi ${firstName} ji! Aapke business requirement${valText} ke liye humne ek simple solution ready kiya hai jo time aur cost dono bachayega. Kya main yahan details/quotation share kar doon?`;
    }
    return `Hi ${firstName} ji, bas ek chhota reminder — aapka special offer/slot${valText} is week close ho raha hai. Confirm karne ke liye bas "YES" reply kar dein, main sab setup karwa deta hoon!`;
  }

  if (tone === "polite") {
    return `Hello ${firstName}, following up from ${brandName} regarding your recent requirement${valText}. Would today be a good time for a quick 5-minute call?`;
  }
  if (tone === "value") {
    return `Hi ${firstName}, we put together a tailored proposal for your requirement${valText} designed to save time and boost conversions. Shall I send over the live link here on WhatsApp?`;
  }
  return `Hi ${firstName}, quick heads-up — the launch pricing we discussed${valText} is valid only this week. Reply "YES" to lock it in and we'll get you started right away.`;
}

export function generateOwnerDigest(
  leads: Lead[],
  quotes: Quotation[],
  team: TeamMember[],
  lang: "hinglish" | "english"
): string[] {
  const activeLeads = leads.filter((l) => l.stage !== "Won" && l.stage !== "Lost");
  const wonValue = leads
    .filter((l) => l.stage === "Won")
    .reduce((acc, l) => acc + l.value, 0);
  const pipelineValue = activeLeads.reduce((acc, l) => acc + l.value, 0);
  const overdueLeads = activeLeads.filter((l) => isOverdue(l.nextFollowUp, l.stage));
  const todayLeads = activeLeads.filter((l) => isToday(l.nextFollowUp));
  const hotLeads = activeLeads.filter((l) => computeLeadScore(l).tier === "Hot");
  const viewedQuotes = quotes.filter((q) => q.views > 0);

  // Top overdue rep
  let worstRep = "";
  let worstCount = 0;
  for (const m of team) {
    const cnt = overdueLeads.filter((l) => l.assignedTo === m.name).length;
    if (cnt > worstCount) {
      worstCount = cnt;
      worstRep = m.name;
    }
  }

  if (lang === "hinglish") {
    return [
      `Active pipeline mein ${activeLeads.length} deals hain (${formatINR(pipelineValue)}) aur ab tak ${formatINR(wonValue)} won ho chuka hai.`,
      `Aaj ${todayLeads.length} follow-ups due hain${overdueLeads.length > 0 ? `, aur ${overdueLeads.length} follow-ups missed/overdue hain${worstRep ? ` (sabse zyada: ${worstRep} — ${worstCount})` : ""}.` : " — zero overdue!"}`,
      `${hotLeads.length} Hot deals ready to close hain${viewedQuotes.length > 0 ? `, aur ${viewedQuotes.length} quotation(s) customer ne abhi khol kar dekhe hain 👀` : "."}`,
      overdueLeads.length > 0
        ? `Action tip: Sabse pehle overdue leads par Power Calling Queue chalao.`
        : `Shabaash! Team follow-up track par hai — naye quotations par focus rakho.`,
    ];
  }

  return [
    `Active pipeline holds ${activeLeads.length} open deals worth ${formatINR(pipelineValue)}, with ${formatINR(wonValue)} already closed won.`,
    `${todayLeads.length} follow-ups are scheduled today${overdueLeads.length > 0 ? ` and ${overdueLeads.length} are overdue${worstRep ? ` (highest: ${worstRep} with ${worstCount})` : ""}.` : " with zero overdue items."}`,
    `${hotLeads.length} Hot deals are prioritized to close next${viewedQuotes.length > 0 ? `, and ${viewedQuotes.length} live quotation(s) have buyer views 👀.` : "."}`,
    overdueLeads.length > 0
      ? `Recommended action: Run the 1-thumb Power Calling Queue on overdue deals first.`
      : `Team execution is on track — focus on moving Demo deals to Quotations.`,
  ];
}
