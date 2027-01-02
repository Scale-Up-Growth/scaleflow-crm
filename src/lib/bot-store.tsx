"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  BotConfig,
  BotIndustryKey,
  BotLead,
  BotObjection,
  BotProductItem,
  BotQrLocation,
  BotWorkspaceState,
  InstagramTrigger,
} from "./bot-types";
import { getSupabaseClient } from "./supabase";
import { useAppStore } from "./store";

const STORAGE_KEY = "scaleflow_salesbot_v1";

export const BOT_INDUSTRY_PRESETS: Record<
  BotIndustryKey,
  { label: string; config: Omit<BotConfig, "slug" | "whatsappNumber"> }
> = {
  agency: {
    label: "Digital Agency / SaaS",
    config: {
      industry: "agency",
      businessName: "ScaleUp Growth Lab",
      botName: "Aarav (AI Sales Closer)",
      city: "Jaipur",
      language: "hinglish",
      salesStyle: "roi_closer",
      offerBanner: "Is week FREE 15-min Growth Audit + Flat 20% OFF Launch Offer",
      welcomeMessage:
        "Namaste! Main Aarav hoon — ScaleUp Growth Lab ka 24×7 AI Sales Advisor. Kya aap zyada quality leads aur automatic sales close karna chahte hain?",
      products: [
        {
          id: "bp-1",
          name: "Meta Ads + AI Lead Engine",
          price: 19999,
          billingLabel: "per month",
          benefit: "High-intent Facebook/Instagram leads seedha CRM mein + 5-sec auto follow-up.",
          lossWithout:
            "Bina structured system ke 40–60% ad budget junk leads & slow replies mein waste hota hai (₹30,000+/mo loss).",
        },
        {
          id: "bp-2",
          name: "Complete AI Sales Suite",
          price: 24999,
          billingLabel: "per year",
          benefit: "Unlimited-user CRM + Hinglish Voice AI + AI Sales Closer Bot ek saath.",
          lossWithout:
            "Extra sales rep salary ₹25k/mo + Zoho per-seat fees milakar har saal ₹3 Lakh+ extra kharcha.",
        },
      ],
      objections: [
        {
          id: "bo-1",
          trigger: "price zyada mehenga budget",
          response:
            "Bilkul valid point hai! Ek mahine mein sirf 2 extra deals close hote hi poora saal ka investment recover ho jaata hai — aur pehle free demo/audit se result khud check karein.",
        },
        {
          id: "bo-2",
          trigger: "soch ke baad me",
          response:
            "Zaroor sochiye — bas itna yaad rakhiye ki delay karne se roz 2–3 hot leads competitors ke paas jaa rahi hain. Main aapko 2-minute comparison WhatsApp par bhej deta hoon.",
        },
      ],
    },
  },
  real_estate: {
    label: "Real Estate / Builder",
    config: {
      industry: "real_estate",
      businessName: "Royal Heights Properties",
      botName: "Riya (Property Advisor)",
      city: "Gurugram",
      language: "hinglish",
      salesStyle: "urgency",
      offerBanner: "Free Site Visit Cab + ₹1.5 Lakh Early Booking Discount (Limited Units)",
      welcomeMessage:
        "Namaste! Main Riya hoon Royal Heights se. Aap 2 BHK / 3 BHK / Commercial investment dekh rahe hain? Budget batayein, main best unit lock karwa deti hoon!",
      products: [
        {
          id: "re-1",
          name: "3 BHK Luxury Corner Flat",
          price: 8500000,
          billingLabel: "starting price",
          benefit: "Ready-to-move, club house, metro se 5 min & 8% rental appreciation zone.",
          lossWithout:
            "Har quarter launch prices 6–10% badh rahe hain — late booking matlab ₹5–8 Lakh extra cost.",
        },
        {
          id: "re-2",
          name: "Commercial High-Street Shop",
          price: 4500000,
          billingLabel: "starting price",
          benefit: "Assured lease ROI + zero maintenance for 1st year.",
          lossWithout:
            "Prime ground-floor corner units fast sell out ho rahe hain — high rental return miss ho jayega.",
        },
      ],
      objections: [
        {
          id: "reo-1",
          trigger: "price zyada mehenga budget",
          response:
            "Is zone mein flexible 20:80 payment plan & home loan approval included hai — pehle free site visit karke comparison khud dekh lijiye.",
        },
        {
          id: "reo-2",
          trigger: "soch ke family baad me",
          response:
            "Bilkul family ke saath decide karein! Weekend par FREE site visit slot reserve kar lein taaki preferred floor hold rahe.",
        },
      ],
    },
  },
  clinic: {
    label: "Clinic / Dental / Aesthetic",
    config: {
      industry: "clinic",
      businessName: "Aura Skin & Dental Care",
      botName: "Dr. Care Assistant",
      city: "Mumbai",
      language: "hinglish",
      salesStyle: "advisor",
      offerBanner: "First Consultation + Digital Scan ₹999 (Limited Daily Slots)",
      welcomeMessage:
        "Namaste! Main Aura Care ki AI assistant hoon. Skin, Hair ya Dental treatment ke liye best doctor slot & exact package jaan sakte hain!",
      products: [
        {
          id: "cl-1",
          name: "Laser Skin Glow Package (4 Sessions)",
          price: 12999,
          billingLabel: "complete package",
          benefit: "US-FDA approved painless laser with dermatologist supervision.",
          lossWithout:
            "Home remedies & delay se pigmentation/marks aur deep ho sakte hain — baad mein cost double hoti hai.",
        },
        {
          id: "cl-2",
          name: "Clear Aligner Smile Makeover",
          price: 59999,
          billingLabel: "EMI available",
          benefit: "Invisible aligners, zero metal braces, 3D smile preview included.",
          lossWithout:
            "Unaligned bite se long-term enamel wear & confidence gap rehta hai — easy EMI se aaj start kar sakte hain.",
        },
      ],
      objections: [
        {
          id: "clo-1",
          trigger: "price zyada mehenga cost",
          response:
            "Hamare paas 0% EMI aur transparent combo packages hain — pehle ₹999 consultation mein exact doctor plan jaan lijiye.",
        },
      ],
    },
  },
  coaching: {
    label: "Coaching / Course Seller",
    config: {
      industry: "coaching",
      businessName: "Apex Career Academy",
      botName: "Kabir (Counselor AI)",
      city: "Kota / Online",
      language: "hinglish",
      salesStyle: "roi_closer",
      offerBanner: "Flat ₹3,000 Scholarship OFF + Free 2 Demo Classes",
      welcomeMessage:
        "Hello! Main Kabir hoon Apex Academy se. Placement-ready batch, fees aur scholarship ke baare mein 1 second mein poochiye!",
      products: [
        {
          id: "co-1",
          name: "Full-Stack + AI Career Program",
          price: 29999,
          billingLabel: "complete cohort",
          benefit: "Live projects, 1-on-1 mentorship & placement interview prep.",
          lossWithout:
            "Bina AI + practical portfolio ke 6–12 mahine job delay matlab ₹2–4 Lakh salary loss.",
        },
      ],
      objections: [
        {
          id: "coo-1",
          trigger: "fees zyada mehenga budget",
          response:
            "Easy monthly EMI available hai + pehli 2 demo classes bilkul FREE hain — sirf pasand aane par enroll karein!",
        },
      ],
    },
  },
  hotel: {
    label: "Hotel / Resort / Venue",
    config: {
      industry: "hotel",
      businessName: "Heritage Courtyard Resort",
      botName: "Meera (Direct Booking AI)",
      city: "Udaipur",
      language: "hinglish",
      salesStyle: "urgency",
      offerBanner: "Direct Book & Save 18% vs MMT/Booking.com + Complimentary Breakfast",
      welcomeMessage:
        "Khamma Ghani! Main Meera hoon Heritage Courtyard se. Direct best rate, wedding group blocks aur room availability check karne ke liye dates batayein!",
      products: [
        {
          id: "ht-1",
          name: "Deluxe Heritage Suite (Direct Rate)",
          price: 3999,
          billingLabel: "per night",
          benefit: "Complimentary breakfast, early check-in subject to availability & free cancellation.",
          lossWithout:
            "OTA portals par same room ₹800–₹1,200/night mehenga padta hai + zero complimentary upgrades.",
        },
        {
          id: "ht-2",
          name: "Wedding / Corporate Group Block (10+ Rooms)",
          price: 34999,
          billingLabel: "per night block",
          benefit: "Private lawn access, group rate lock & dedicated event coordinator.",
          lossWithout:
            "Peak season dates fast block ho jaati hain — baad mein split venues lene padte hain.",
        },
      ],
      objections: [
        {
          id: "hto-1",
          trigger: "price zyada mmt online sasta",
          response:
            "Direct booking par hum OTA commission (18–22%) bacha kar aapko guaranteed best rate + free breakfast dete hain! WhatsApp share karein, instant price-match quote bhejti hoon.",
        },
      ],
    },
  },
  b2b: {
    label: "B2B Manufacturing / Trader",
    config: {
      industry: "b2b",
      businessName: "BharatPack Solutions",
      botName: "Vikram (B2B Sales Desk)",
      city: "Ahmedabad",
      language: "hinglish",
      salesStyle: "roi_closer",
      offerBanner: "Wholesale Bulk Pricing + Free Sample Dispatch in 24 hrs",
      welcomeMessage:
        "Namaste! BharatPack B2B Desk mein swagat hai. Product, MOQ ya GST wholesale rate jaanne ke liye apni requirement likhiye!",
      products: [
        {
          id: "b2b-1",
          name: "Custom Printed Corrugated Boxes (Bulk)",
          price: 18500,
          billingLabel: "per 1,000 pcs",
          benefit: "3-ply/5-ply export quality, GST invoice & pan-India dispatch.",
          lossWithout:
            "Local retailers se ₹4–₹6/box zyada dene par monthly ₹20k–₹50k margin seedha kam hota hai.",
        },
      ],
      objections: [
        {
          id: "b2bo-1",
          trigger: "rate zyada price moq",
          response:
            "Direct factory pricing + volume slab discount hai! Quantity aur WhatsApp number share karein — 10 min mein GST proforma quote bhej denge.",
        },
      ],
    },
  },
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const DEFAULT_CHANNEL_EXTRAS = {
  voiceEnabled: true,
  widgetLabel: "Chat with AI",
  whatsappVerifyToken: "scaleflow_wa_bot_2026",
  whatsappPhoneNumberId: "",
  whatsappAccessToken: "",
  instagramHandle: "@scaleupgrowth.ai",
  instagramVerifyToken: "scaleflow_ig_bot_2026",
  instagramTriggers: [
    {
      id: "igt-1",
      keyword: "PRICE",
      commentReply: "Sent exact price & today's offer in your DM {username}! Please check.",
      dmOpening: "Namaste! Aapne hamari Reel par PRICE comment kiya tha — yahan hai exact rate & limited-time offer:",
    },
    {
      id: "igt-2",
      keyword: "DEMO",
      commentReply: "Free demo link aapke DM mein bhej diya {username}!",
      dmOpening: "Hi! Free 7-Day Trial / Demo slot lock karne ke liye apna WhatsApp number share karein:",
    },
    {
      id: "igt-3",
      keyword: "LINK",
      commentReply: "Check DM {username} — direct link bhej diya hai!",
      dmOpening: "Here is today's exclusive offer link & pricing breakdown:",
    },
  ] as InstagramTrigger[],
  qrLocations: [
    { id: "qrl-1", label: "Reception Counter", placement: "Desk Standee", scans: 42 },
    { id: "qrl-2", label: "Entrance Poster", placement: "Glass Door A4", scans: 28 },
    { id: "qrl-3", label: "Visiting Card", placement: "Back Side QR", scans: 19 },
    { id: "qrl-4", label: "Exhibition Stall", placement: "Roll-up Banner", scans: 35 },
  ] as BotQrLocation[],
  address: "MI Road, Near Panch Batti, Jaipur",
  timings: "Mon–Sat, 10:00 AM – 7:30 PM",
  usp: "Unlimited team users, zero per-seat tax & 5-minute AI setup for any business.",
  websiteUrl: "",
  unansweredQuestions: [],
};

function buildDefaultState(): BotWorkspaceState {
  const preset = BOT_INDUSTRY_PRESETS.agency.config;
  return {
    config: {
      slug: "live",
      whatsappNumber: "919876543210",
      ...DEFAULT_CHANNEL_EXTRAS,
      ...preset,
    },
    leads: [
      {
        id: "botlead-1",
        name: "Suresh Agarwal",
        phone: "9829011223",
        requirement: "Meta Ads + AI Lead Engine for Jaipur showroom",
        intent: "Hot",
        sourceSlug: "live",
        pushedToCrm: false,
        createdAt: "2026-12-30T10:30:00.000Z",
      },
      {
        id: "botlead-2",
        name: "Neha Malhotra",
        phone: "9811144556",
        requirement: "Complete AI Sales Suite demo for 8-person team",
        intent: "Warm",
        sourceSlug: "live",
        pushedToCrm: true,
        createdAt: "2026-12-29T15:15:00.000Z",
      },
    ],
    totalConversations: 48,
    objectionsHandled: 19,
  };
}

interface BotStoreContextValue {
  botState: BotWorkspaceState;
  updateConfig: (patch: Partial<BotConfig>) => void;
  applyIndustryPreset: (industry: BotIndustryKey) => void;
  addProduct: (item: Omit<BotProductItem, "id">) => void;
  updateProduct: (id: string, patch: Partial<BotProductItem>) => void;
  deleteProduct: (id: string) => void;
  addObjection: (item: Omit<BotObjection, "id">) => void;
  updateObjection: (id: string, patch: Partial<BotObjection>) => void;
  deleteObjection: (id: string) => void;
  applyScannedBrain: (brain: Partial<BotConfig>) => void;
  logUnansweredQuestion: (question: string) => void;
  resolveUnansweredQuestion: (id: string, keywordTrigger: string, answer: string) => void;
  dismissUnansweredQuestion: (id: string) => void;
  addInstagramTrigger: (item: Omit<InstagramTrigger, "id">) => void;
  deleteInstagramTrigger: (id: string) => void;
  addQrLocation: (item: Omit<BotQrLocation, "id" | "scans">) => void;
  deleteQrLocation: (id: string) => void;
  captureBotLead: (lead: Omit<BotLead, "id" | "pushedToCrm" | "createdAt">) => BotLead;
  markLeadPushedToCrm: (id: string) => void;
  incrementStats: (delta?: { conversations?: number; objections?: number }) => void;
  resetBotDemo: () => void;
}

const BotStoreContext = createContext<BotStoreContextValue | null>(null);

export function BotStoreProvider({ children }: { children: React.ReactNode }) {
  const { auth } = useAppStore();
  const [botState, setBotState] = useState<BotWorkspaceState>(() => buildDefaultState());
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BotWorkspaceState>;
        if (parsed.config && Array.isArray(parsed.config.products)) {
          setBotState((prev) => ({
            ...prev,
            ...parsed,
            config: {
              ...DEFAULT_CHANNEL_EXTRAS,
              ...prev.config,
              ...parsed.config,
              instagramTriggers:
                Array.isArray(parsed.config?.instagramTriggers) &&
                parsed.config.instagramTriggers.length > 0
                  ? parsed.config.instagramTriggers
                  : DEFAULT_CHANNEL_EXTRAS.instagramTriggers,
              qrLocations:
                Array.isArray(parsed.config?.qrLocations) &&
                parsed.config.qrLocations.length > 0
                  ? parsed.config.qrLocations
                  : DEFAULT_CHANNEL_EXTRAS.qrLocations,
            },
          }));
        }
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  // Hydrate from Supabase bot_workspaces when signed in
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb || !auth.workspaceId || auth.cloudStatus !== "connected") return;
    let active = true;
    sb.from("bot_workspaces")
      .select("data")
      .eq("workspace_id", auth.workspaceId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data?.data) return;
        const cloud = data.data as Partial<BotWorkspaceState>;
        if (cloud.config && Array.isArray(cloud.config.products)) {
          setBotState((prev) => ({ ...prev, ...cloud }));
        }
      });
    return () => {
      active = false;
    };
  }, [auth.workspaceId, auth.cloudStatus]);

  // Persist locally & optionally to Supabase
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(botState));
    } catch {
      // ignore
    }
    const sb = getSupabaseClient();
    if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
      void sb
        .from("bot_workspaces")
        .upsert({
          workspace_id: auth.workspaceId,
          data: botState,
          updated_at: new Date().toISOString(),
        })
        .then(() => undefined);
    }
  }, [botState, hydrated, auth.workspaceId, auth.cloudStatus]);

  const updateConfig = useCallback((patch: Partial<BotConfig>) => {
    setBotState((prev) => ({
      ...prev,
      config: { ...prev.config, ...patch },
    }));
  }, []);

  const applyIndustryPreset = useCallback((industry: BotIndustryKey) => {
    const preset = BOT_INDUSTRY_PRESETS[industry].config;
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        ...preset,
      },
    }));
  }, []);

  const addProduct = useCallback((item: Omit<BotProductItem, "id">) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        products: [...prev.config.products, { ...item, id: makeId("bp") }],
      },
    }));
  }, []);

  const updateProduct = useCallback((id: string, patch: Partial<BotProductItem>) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        products: prev.config.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      },
    }));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        products: prev.config.products.filter((p) => p.id !== id),
      },
    }));
  }, []);

  const addObjection = useCallback((item: Omit<BotObjection, "id">) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        objections: [...prev.config.objections, { ...item, id: makeId("bo") }],
      },
    }));
  }, []);

  const updateObjection = useCallback((id: string, patch: Partial<BotObjection>) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        objections: prev.config.objections.map((o) => (o.id === id ? { ...o, ...patch } : o)),
      },
    }));
  }, []);

  const deleteObjection = useCallback((id: string) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        objections: prev.config.objections.filter((o) => o.id !== id),
      },
    }));
  }, []);

  const applyScannedBrain = useCallback((brain: Partial<BotConfig>) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        businessName: brain.businessName || prev.config.businessName,
        city: brain.city !== undefined && brain.city !== "" ? brain.city : prev.config.city,
        whatsappNumber:
          brain.whatsappNumber && brain.whatsappNumber.trim()
            ? brain.whatsappNumber.trim()
            : prev.config.whatsappNumber,
        address:
          brain.address !== undefined && brain.address !== "" ? brain.address : prev.config.address,
        timings:
          brain.timings !== undefined && brain.timings !== "" ? brain.timings : prev.config.timings,
        usp: brain.usp !== undefined && brain.usp !== "" ? brain.usp : prev.config.usp,
        websiteUrl:
          brain.websiteUrl !== undefined && brain.websiteUrl !== ""
            ? brain.websiteUrl
            : prev.config.websiteUrl,
        offerBanner:
          brain.offerBanner !== undefined && brain.offerBanner !== ""
            ? brain.offerBanner
            : prev.config.offerBanner,
        welcomeMessage:
          brain.welcomeMessage && brain.welcomeMessage.trim()
            ? brain.welcomeMessage
            : prev.config.welcomeMessage,
        products:
          Array.isArray(brain.products) && brain.products.length > 0
            ? brain.products
            : prev.config.products,
        objections:
          Array.isArray(brain.objections) && brain.objections.length > 0
            ? brain.objections
            : prev.config.objections,
      },
    }));
  }, []);

  const logUnansweredQuestion = useCallback((question: string) => {
    const clean = question.trim();
    if (clean.length < 6) return;
    setBotState((prev) => {
      const existing = prev.config.unansweredQuestions || [];
      if (existing.some((q) => q.question.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        config: {
          ...prev.config,
          unansweredQuestions: [
            { id: makeId("uq"), question: clean, askedAt: new Date().toISOString() },
            ...existing,
          ].slice(0, 25),
        },
      };
    });
  }, []);

  const resolveUnansweredQuestion = useCallback(
    (id: string, keywordTrigger: string, answer: string) => {
      if (!answer.trim()) return;
      setBotState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          objections: [
            {
              id: makeId("bo"),
              trigger: keywordTrigger.trim(),
              response: answer.trim(),
            },
            ...prev.config.objections,
          ],
          unansweredQuestions: (prev.config.unansweredQuestions || []).filter((q) => q.id !== id),
        },
      }));
    },
    []
  );

  const dismissUnansweredQuestion = useCallback((id: string) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        unansweredQuestions: (prev.config.unansweredQuestions || []).filter((q) => q.id !== id),
      },
    }));
  }, []);

  const addInstagramTrigger = useCallback((item: Omit<InstagramTrigger, "id">) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        instagramTriggers: [
          ...(prev.config.instagramTriggers || []),
          { ...item, id: makeId("igt"), keyword: item.keyword.toUpperCase().trim() },
        ],
      },
    }));
  }, []);

  const deleteInstagramTrigger = useCallback((id: string) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        instagramTriggers: (prev.config.instagramTriggers || []).filter((t) => t.id !== id),
      },
    }));
  }, []);

  const addQrLocation = useCallback((item: Omit<BotQrLocation, "id" | "scans">) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        qrLocations: [
          ...(prev.config.qrLocations || []),
          { ...item, id: makeId("qrl"), scans: 0 },
        ],
      },
    }));
  }, []);

  const deleteQrLocation = useCallback((id: string) => {
    setBotState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        qrLocations: (prev.config.qrLocations || []).filter((q) => q.id !== id),
      },
    }));
  }, []);

  const captureBotLead = useCallback(
    (lead: Omit<BotLead, "id" | "pushedToCrm" | "createdAt">): BotLead => {
      const created: BotLead = {
        ...lead,
        id: makeId("botlead"),
        pushedToCrm: false,
        createdAt: new Date().toISOString(),
      };
      setBotState((prev) => ({
        ...prev,
        leads: [created, ...prev.leads],
      }));
      return created;
    },
    []
  );

  const markLeadPushedToCrm = useCallback((id: string) => {
    setBotState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === id ? { ...l, pushedToCrm: true } : l)),
    }));
  }, []);

  const incrementStats = useCallback(
    (delta?: { conversations?: number; objections?: number }) => {
      setBotState((prev) => ({
        ...prev,
        totalConversations: prev.totalConversations + (delta?.conversations || 0),
        objectionsHandled: prev.objectionsHandled + (delta?.objections || 0),
      }));
    },
    []
  );

  const resetBotDemo = useCallback(() => {
    const fresh = buildDefaultState();
    setBotState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  return (
    <BotStoreContext.Provider
      value={{
        botState,
        updateConfig,
        applyIndustryPreset,
        addProduct,
        updateProduct,
        deleteProduct,
        addObjection,
        updateObjection,
        deleteObjection,
        applyScannedBrain,
        logUnansweredQuestion,
        resolveUnansweredQuestion,
        dismissUnansweredQuestion,
        addInstagramTrigger,
        deleteInstagramTrigger,
        addQrLocation,
        deleteQrLocation,
        captureBotLead,
        markLeadPushedToCrm,
        incrementStats,
        resetBotDemo,
      }}
    >
      {children}
    </BotStoreContext.Provider>
  );
}

export function useBotStore(): BotStoreContextValue {
  const ctx = useContext(BotStoreContext);
  if (!ctx) throw new Error("useBotStore must be used inside BotStoreProvider");
  return ctx;
}
