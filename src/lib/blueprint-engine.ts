import type { PricingPlan, ProductItem, ProductUpdateNote } from "./types";
import { getProductRoute } from "./product-guides";

export const BLUEPRINT_STORAGE_KEY = "scaleflow_business_blueprint_v1";
export const DISMISSED_SUGGESTIONS_KEY = "scaleflow_dismissed_suggestions_v1";

export type DealValueTier = "under_2k" | "2k_20k" | "20k_2l" | "2l_plus";
export type MonthlyVolumeTier = "under_50" | "50_200" | "200_1000" | "1000_plus";
export type SalesHandlingMode = "owner_solo" | "telecallers_1_3" | "sales_team_4plus" | "whatsapp_excel";
export type BlueprintTeamSize = "1–5" | "6–15" | "16–50" | "50+";

export interface BlueprintAnswers {
  businessType: string;
  customBusinessType?: string;
  dealValue: DealValueTier;
  monthlyVolume: MonthlyVolumeTier;
  channels: string[];
  salesHandling: SalesHandlingMode;
  teamSize: BlueprintTeamSize;
  headaches: string[];
}

export interface BlueprintLeadInfo {
  name: string;
  businessName: string;
  phone: string;
  email: string;
}

export interface BlueprintRecommendation {
  product: ProductItem;
  whyForYou: string;
  problemSolved: string;
  rolloutPhase: "Day 1" | "Week 2" | "Week 3";
  monthlyEqPrice: number;
  annualPrice: number;
  latestUpdates: ProductUpdateNote[];
}

export interface BlueprintResult {
  businessLabel: string;
  verdict: {
    mode: "full_ai" | "hybrid_telecaller";
    aiPercent: number;
    humanPercent: number;
    headline: string;
    explanation: string;
    aiRole: string;
    humanRole: string;
  };
  roi: {
    monthlyLeakageInr: number;
    stackMonthlyEqInr: number;
    stackAnnualInr: number;
    dealsToRecoverYear: number;
  };
  beforeSteps: string[];
  afterSteps: string[];
  recommendations: BlueprintRecommendation[];
}

export interface SavedBlueprint {
  answers: BlueprintAnswers;
  lead: BlueprintLeadInfo;
  recommendedIds: string[];
  verdictMode: "full_ai" | "hybrid_telecaller";
  monthlyLeakageInr: number;
  createdAt: string;
}

const DEAL_VALUE_MID: Record<DealValueTier, number> = {
  under_2k: 1200,
  "2k_20k": 8500,
  "20k_2l": 65000,
  "2l_plus": 320000,
};

const VOLUME_MID: Record<MonthlyVolumeTier, number> = {
  under_50: 35,
  "50_200": 120,
  "200_1000": 450,
  "1000_plus": 1200,
};

function isHospitalityHotel(label: string): boolean {
  return /hotel|resort|homestay|lodge|villa|guest house/i.test(label);
}

function isHospitalityRestaurant(label: string): boolean {
  return /restaurant|cafe|cloud kitchen|dhaba|bakery|bistro|food/i.test(label);
}

function isEventsVenue(label: string): boolean {
  return /event|wedding|party|banquet|concert|club|expo|exhibition/i.test(label);
}

function getPlanMonthlyEq(productId: string, plans: PricingPlan[]): { monthlyEq: number; annual: number } {
  const pPlans = plans.filter((pl) => pl.productId === productId);
  const chosen = pPlans.find((pl) => pl.highlighted) || pPlans[0];
  const annual = chosen?.annualPrice || 14999;
  return { monthlyEq: Math.max(1, Math.round(annual / 12)), annual };
}

export function generateBusinessBlueprint(
  answers: BlueprintAnswers,
  products: ProductItem[],
  plans: PricingPlan[],
  productUpdates: ProductUpdateNote[] = []
): BlueprintResult {
  const businessLabel =
    answers.businessType === "Other / My Own Business (Custom)" && answers.customBusinessType?.trim()
      ? answers.customBusinessType.trim()
      : answers.businessType || "Growing Business";

  const isHotel = isHospitalityHotel(businessLabel);
  const isRestaurant = isHospitalityRestaurant(businessLabel);
  const isEvents = isEventsVenue(businessLabel);
  const isHighTicket =
    answers.dealValue === "20k_2l" ||
    answers.dealValue === "2l_plus" ||
    /real estate|builder|jewellery|b2b|manufacturing|solar|interior|agency/i.test(businessLabel);

  const liveMap = new Map(
    products.filter((p) => p.status === "live").map((p) => [p.id, p])
  );

  // Honest Sales Model Verdict (Full AI Autopilot vs Hybrid AI Filter + Telecaller)
  const verdict: BlueprintResult["verdict"] = isHighTicket
    ? {
        mode: "hybrid_telecaller",
        aiPercent: answers.dealValue === "2l_plus" ? 65 : 70,
        humanPercent: answers.dealValue === "2l_plus" ? 35 : 30,
        headline: "Hybrid AI Filter + Telecaller Closing Model (Best for High-Ticket Sales)",
        explanation:
          "Honestly batayein to high-value deals ko sirf chatbot akela close nahi kar pata — buyer trust & final call human ke saath karta hai. Isliye AI Bot pehle junk leads filter karega taaki aapki telecaller sirf verified, Hot buyers par call kare (70% time saved!).",
        aiRole:
          "24×7 1-sec reply, ₹ price/range share, budget + city + timeline qualify, objections clear & overdue WhatsApp follow-ups.",
        humanRole:
          "Sirf Hot & Verified leads par consultative closing call, site visit/demo/custom quote negotiation & final deal lock.",
      }
    : {
        mode: "full_ai",
        aiPercent: 85,
        humanPercent: 15,
        headline: "85% Full AI Autopilot Sales Model (Zero Extra Telecaller Needed)",
        explanation:
          "Aapke deal size aur volume ke liye AI Sales Bots + WhatsApp/QR automation zyada tar enquiries ko khud close aur book kar sakte hain — extra calling team ki salary (₹25k–₹35k/mo) bach jayegi!",
        aiRole:
          "Instant reply, offers/prices pitch, booking/WhatsApp number capture, review collection & repeat follow-ups 24×7.",
        humanRole:
          "Sirf VIP exceptions, custom requests & order/service delivery par focus — owner roz 30-sec digest dekhega.",
      };

  // Dynamic scoring for live products (STRICT vertical safety!)
  const scoreMap = new Map<string, { score: number; why: string; problem: string }>();
  const addScore = (id: string, pts: number, why: string, problem: string) => {
    if (!liveMap.has(id)) return;
    const prev = scoreMap.get(id);
    if (!prev || pts > prev.score) {
      scoreMap.set(id, { score: (prev?.score || 0) + pts, why, problem });
    } else {
      scoreMap.set(id, { ...prev, score: prev.score + pts });
    }
  };

  if (isHotel) {
    addScore(
      "hotel-management",
      120,
      `Direct bookings, Room Rack, GST Folio + Bill-End Google Review Shield specifically built for ${businessLabel}.`,
      "Eliminates 18–22% OTA commissions, paper registers & slow check-ins."
    );
  }
  if (isRestaurant) {
    addScore(
      "restaurant-software",
      120,
      `Visual table map, zero-commission QR menu, Live KDS, exact UPI QR bill & anti-theft galla match for ${businessLabel}.`,
      "Stops Zomato/Swiggy commission leakage, KOT mix-ups & cash mismatch."
    );
  }
  if (isEvents) {
    addScore(
      "qr-checkin",
      115,
      "Generate party/event QR passes with advance/pending balance gate alerts & anti-duplicate scanning.",
      "Stops fake screenshot entries & gate payment chaos."
    );
  }

  // Sales & Leads
  if (
    answers.channels.includes("Meta / Google Ads") ||
    answers.channels.includes("IndiaMART") ||
    answers.salesHandling === "telecallers_1_3" ||
    answers.salesHandling === "sales_team_4plus" ||
    answers.headaches.includes("Missed follow-ups") ||
    answers.headaches.includes("Junk leads wasting telecaller time") ||
    isHighTicket
  ) {
    addScore(
      "sales-crm",
      100,
      isHighTicket
        ? "Unlimited-user CRM receives AI-filtered hot leads, tracks GST quotations & trains Meta Ads CAPI automatically."
        : "Centralize every enquiry with Hinglish Voice-to-CRM, Power Calling & zero per-seat fees.",
      "Stops 40–60% lost leads from missed follow-ups & WhatsApp chaos."
    );
  }

  // Channel-matched AI Bots
  if (answers.channels.includes("Instagram Reels")) {
    addScore(
      "instagram-ai-bot",
      95,
      "Turns viral Reel 'PRICE' / 'LINK' comments into instant public replies + qualifying Auto-DMs 24×7.",
      "Stops losing hot Reel viewers who wait hours for a manual DM reply."
    );
  }
  if (
    answers.channels.includes("WhatsApp") ||
    answers.headaches.includes("Late-night unplied leads")
  ) {
    addScore(
      "whatsapp-ai-bot",
      92,
      "Replies inside WhatsApp in 1 second 24×7, filters junk buyers & captures ready numbers automatically.",
      "Saves midnight enquiries & repetitive manual rate replies."
    );
  }
  if (answers.channels.includes("Website")) {
    addScore(
      "ai-sales-bot",
      90,
      "1-line floating chat bubble trained on your Master Business Brain qualifies & converts website visitors 24×7.",
      "Replaces dead Contact Us forms with an active closer."
    );
  }
  if (answers.channels.includes("Walk-In / Offline") && !isHotel && !isRestaurant) {
    addScore(
      "voice-qr-bot",
      82,
      "Showroom/counter QR standee lets walk-in buyers tap mic, speak Hinglish & get instant rates/offers.",
      "Captures walk-in shoppers who leave without speaking to busy staff."
    );
  }

  // Team & Attendance
  if (
    answers.teamSize === "6–15" ||
    answers.teamSize === "16–50" ||
    answers.teamSize === "50+" ||
    answers.headaches.includes("Fake attendance & staff accountability")
  ) {
    addScore(
      "attendance",
      answers.headaches.includes("Fake attendance & staff accountability") ? 88 : 65,
      `Selfie + GPS geo-fence attendance, Reception PIN Kiosk & 1-click PDF salary slips for your ${answers.teamSize} team.`,
      "Eliminates proxy punches, biometric failures & payroll arguments."
    );
    if (answers.teamSize === "16–50" || answers.teamSize === "50+") {
      addScore(
        "hrm",
        60,
        "Daily SOP checklists, Hinglish Voice-to-Task & live 0–100% accountability scoreboard.",
        "Keeps every staff member accountable without micromanaging."
      );
    }
  }

  // Ensure minimum 2 solid live recommendations
  if (scoreMap.size < 2) {
    addScore(
      "sales-crm",
      70,
      "Unlimited-user Sales CRM with Hinglish Voice-to-CRM & WhatsApp follow-ups.",
      "Organizes all leads, quotes & renewals in one calm place."
    );
    addScore(
      "ai-sales-bot",
      68,
      "24×7 AI Website & link closer trained in 2 minutes using the 5-Question Wizard.",
      "Handles enquiries instantly even when you are busy."
    );
  }

  // Sort & pick top 4 max (keep focused & zero-overwhelm)
  const ranked = Array.from(scoreMap.entries())
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 4);

  const phases: Array<"Day 1" | "Week 2" | "Week 3"> = ["Day 1", "Week 2", "Week 3", "Week 3"];
  const recommendations: BlueprintRecommendation[] = ranked.map(([pid, info], idx) => {
    const product = liveMap.get(pid)!;
    const priceInfo = getPlanMonthlyEq(pid, plans);
    return {
      product,
      whyForYou: info.why,
      problemSolved: info.problem,
      rolloutPhase: phases[idx] || "Week 3",
      monthlyEqPrice: priceInfo.monthlyEq,
      annualPrice: priceInfo.annual,
      latestUpdates: productUpdates.filter((u) => u.productId === pid).slice(0, 2),
    };
  });

  // Personalized ROI / Leakage Math (conservative realistic India MSME formula)
  const vol = VOLUME_MID[answers.monthlyVolume];
  const deal = DEAL_VALUE_MID[answers.dealValue];
  const leakedDealsPerMonth = Math.max(1, Math.round(vol * 0.04)); // conservative 4% lost to slow replies
  const rawLeak = Math.round(leakedDealsPerMonth * deal * 0.35);
  const monthlyLeakageInr = Math.min(Math.max(rawLeak, 18000), 450000);
  const stackMonthlyEqInr = recommendations.reduce((s, r) => s + r.monthlyEqPrice, 0);
  const stackAnnualInr = recommendations.reduce((s, r) => s + r.annualPrice, 0);
  const dealsToRecoverYear = Math.max(1, Math.ceil(stackAnnualInr / Math.max(deal, 1)));

  const channelSummary =
    answers.channels.length > 0 ? answers.channels.slice(0, 3).join(" / ") : "Ads / WhatsApp";

  const beforeSteps = [
    `${channelSummary} se enquiries aati hain`,
    answers.headaches[0]
      ? `Main problem: ${answers.headaches[0]}`
      : "Late reply & manual follow-up chaos",
    isHighTicket
      ? "Telecaller ka 70% time junk / low-budget calls mein waste"
      : "Raat & busy hours mein buyers competitor ke paas chale jaate hain",
    `Estimated Leakage: ~₹${monthlyLeakageInr.toLocaleString("en-IN")}/month`,
  ];

  const afterSteps = [
    `${channelSummary} → AI Bot 1-second mein warm Hinglish reply deta hai`,
    isHighTicket
      ? "AI budget & urgency filter karke sirf HOT leads Sales CRM mein bhejta hai"
      : "AI Bot khud rate, fayda & offer samjha kar WhatsApp / booking lock karta hai",
    isHotel
      ? "Direct bookings + GST Folio + Review Shield se OTA commission save"
      : isRestaurant
      ? "QR Menu + Live KDS + exact UPI bill se fast table turn & zero theft"
      : "Meta CAPI wapas signal bhej kar ad quality improve karta hai",
    "Owner roz 30-second evening digest dekhta hai — zero chaos!",
  ];

  return {
    businessLabel,
    verdict,
    roi: {
      monthlyLeakageInr,
      stackMonthlyEqInr,
      stackAnnualInr,
      dealsToRecoverYear,
    },
    beforeSteps,
    afterSteps,
    recommendations,
  };
}

export interface SmartDashboardSuggestion {
  key: string;
  kind: "upgrade" | "new_feature";
  productId: string;
  badge: string;
  title: string;
  reason: string;
  benefit: string;
  ctaLabel: string;
  ctaHref: string;
}

export function computeDashboardSmartSuggestion(params: {
  businessType: string;
  teamSize: string;
  ownedProductIds: string[];
  crmTeamCount: number;
  botLeadCount: number;
  savedBlueprint: SavedBlueprint | null;
  products: ProductItem[];
  productUpdates: ProductUpdateNote[];
  dismissedIds: string[];
}): SmartDashboardSuggestion | null {
  const {
    businessType,
    teamSize,
    ownedProductIds,
    crmTeamCount,
    botLeadCount,
    savedBlueprint,
    products,
    productUpdates,
    dismissedIds,
  } = params;

  const liveProducts = products.filter((p) => p.status === "live");
  const isHotel = isHospitalityHotel(businessType);
  const isRestaurant = isHospitalityRestaurant(businessType);

  // 1. Check if any OWNED product has a newly announced improvement not dismissed
  for (const upd of productUpdates) {
    const key = `upd-${upd.id}`;
    if (dismissedIds.includes(key)) continue;
    if (!ownedProductIds.includes(upd.productId)) continue;
    const prod = liveProducts.find((p) => p.id === upd.productId);
    if (!prod) continue;
    return {
      key,
      kind: "new_feature",
      productId: prod.id,
      badge: `New Improvement in ${prod.shortTitle}`,
      title: upd.title,
      reason: `Aapke unlocked software (${prod.name}) mein abhi ek naya upgrade live hua hai.`,
      benefit: upd.detail,
      ctaLabel: "Open & Try New Feature",
      ctaHref: getProductRoute(prod.id),
    };
  }

  // 2. Smart usage-based & Blueprint-matched missing product suggestion (MAX 1 calm card!)
  const candidates: SmartDashboardSuggestion[] = [];

  // Saved Blueprint recommended missing products first
  if (savedBlueprint) {
    for (const pid of savedBlueprint.recommendedIds) {
      if (ownedProductIds.includes(pid) || dismissedIds.includes(pid)) continue;
      if (pid === "hotel-management" && !isHotel) continue;
      if (pid === "restaurant-software" && !isRestaurant) continue;
      const prod = liveProducts.find((p) => p.id === pid);
      if (!prod) continue;
      candidates.push({
        key: pid,
        kind: "upgrade",
        productId: pid,
        badge: "From Your AI Business Blueprint",
        title: `Next Best Automation: ${prod.name}`,
        reason: `Aapke ${savedBlueprint.answers.businessType} Blueprint ke hisaab se yeh module add karne se workflow aur smooth ho jayega.`,
        benefit: prod.tagline,
        ctaLabel: "Explore This Software",
        ctaHref: `/${prod.slug}`,
      });
    }
  }

  // Usage signal: growing team inside CRM -> suggest Attendance
  if (
    (crmTeamCount >= 4 || teamSize === "6–15" || teamSize === "16–50" || teamSize === "50+") &&
    !ownedProductIds.includes("attendance") &&
    !dismissedIds.includes("attendance")
  ) {
    const prod = liveProducts.find((p) => p.id === "attendance");
    if (prod) {
      candidates.push({
        key: "attendance",
        kind: "upgrade",
        productId: "attendance",
        badge: "Smart Team Tip",
        title: "Automate Attendance & Salary Slips Too",
        reason: `Aapki team badh rahi hai (${crmTeamCount}+ members). Selfie + GPS attendance aur automatic salary slips connect karein?`,
        benefit: prod.tagline,
        ctaLabel: "See Smart Attendance",
        ctaHref: `/${prod.slug}`,
      });
    }
  }

  // Usage signal: AI Bot already capturing leads -> suggest Sales CRM
  if (
    botLeadCount >= 2 &&
    !ownedProductIds.includes("sales-crm") &&
    !dismissedIds.includes("sales-crm")
  ) {
    const prod = liveProducts.find((p) => p.id === "sales-crm");
    if (prod) {
      candidates.push({
        key: "sales-crm",
        kind: "upgrade",
        productId: "sales-crm",
        badge: "Smart Growth Tip",
        title: "Connect Your Bot Leads to Sales CRM + Meta CAPI",
        reason: `Aapka AI Bot already ${botLeadCount} leads capture kar chuka hai — CRM se follow-ups & Meta Ads quality aur improve hogi.`,
        benefit: prod.tagline,
        ctaLabel: "Explore Sales CRM",
        ctaHref: `/${prod.slug}`,
      });
    }
  }

  return candidates[0] || null;
}
