import type { PricingPlan, ProductItem } from "./types";

export const LIVE_PRODUCT_IDS = [
  "sales-crm",
  "whatsapp-automation",
  "ai-sales-bot",
  "whatsapp-ai-bot",
  "instagram-ai-bot",
  "voice-qr-bot",
  "qr-checkin",
  "attendance",
  "hrm",
  "restaurant-software",
  "hotel-management",
] as const;

export const PRODUCT_APP_ROUTES: Record<string, string> = {
  "sales-crm": "/app",
  "whatsapp-automation": "/app",
  "ai-sales-bot": "/bot-app",
  "whatsapp-ai-bot": "/whatsapp-bot-app",
  "instagram-ai-bot": "/instagram-bot-app",
  "voice-qr-bot": "/voice-bot-app",
  "qr-checkin": "/qr-app",
  attendance: "/attendance-app",
  hrm: "/hrm-app",
  "restaurant-software": "/restaurant-app",
  "hotel-management": "/hotel-app",
};

export function getProductRoute(productId: string): string {
  return PRODUCT_APP_ROUTES[productId] || "/app";
}

export function getProductIdFromPath(pathname: string): string | null {
  if (pathname.startsWith("/whatsapp-bot-app") || pathname.startsWith("/whatsapp-ai-bot")) {
    return "whatsapp-ai-bot";
  }
  if (pathname.startsWith("/instagram-bot-app") || pathname.startsWith("/instagram-ai-bot")) {
    return "instagram-ai-bot";
  }
  if (pathname.startsWith("/voice-bot-app") || pathname.startsWith("/voice-qr-bot")) {
    return "voice-qr-bot";
  }
  if (pathname.startsWith("/bot-app") || pathname.startsWith("/ai-sales-bot") || pathname.startsWith("/bot/")) {
    return "ai-sales-bot";
  }
  if (pathname.startsWith("/qr-app") || pathname.startsWith("/qr-checkin")) return "qr-checkin";
  if (pathname.startsWith("/attendance-app") || pathname.startsWith("/attendance")) return "attendance";
  if (pathname.startsWith("/hrm-app") || pathname.startsWith("/hrm")) return "hrm";
  if (pathname.startsWith("/restaurant-app") || pathname.startsWith("/restaurant-software")) {
    return "restaurant-software";
  }
  if (pathname.startsWith("/hotel-app") || pathname.startsWith("/hotel-management")) {
    return "hotel-management";
  }
  if (pathname.startsWith("/whatsapp-automation")) return "whatsapp-automation";
  if (pathname.startsWith("/app") || pathname.startsWith("/crm")) return "sales-crm";
  return null;
}

export function parseEmbedVideoUrl(
  rawUrl?: string | null
): { kind: "iframe" | "video"; src: string } | null {
  const url = (rawUrl || "").trim();
  if (!url) return null;

  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();

    // Direct video files
    if (/\.(mp4|webm|ogg)$/i.test(u.pathname)) {
      return { kind: "video", src: url };
    }

    // YouTube
    if (host.includes("youtube.com") || host.includes("youtu.be")) {
      let vid = "";
      if (host.includes("youtu.be")) {
        vid = u.pathname.replace("/", "").split("/")[0];
      } else if (u.pathname.startsWith("/shorts/")) {
        vid = u.pathname.replace("/shorts/", "").split("/")[0];
      } else if (u.pathname.startsWith("/embed/")) {
        return { kind: "iframe", src: url };
      } else {
        vid = u.searchParams.get("v") || "";
      }
      if (vid) {
        return { kind: "iframe", src: `https://www.youtube.com/embed/${vid}?rel=0` };
      }
    }

    // Loom
    if (host.includes("loom.com")) {
      if (u.pathname.includes("/embed/")) return { kind: "iframe", src: url };
      const match = u.pathname.match(/\/share\/([a-zA-Z0-9]+)/);
      if (match?.[1]) {
        return { kind: "iframe", src: `https://www.loom.com/embed/${match[1]}` };
      }
    }

    // Vimeo
    if (host.includes("vimeo.com")) {
      if (host.includes("player.vimeo.com")) return { kind: "iframe", src: url };
      const match = u.pathname.match(/\/(\d+)/);
      if (match?.[1]) {
        return { kind: "iframe", src: `https://player.vimeo.com/video/${match[1]}` };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export interface ProductGuideStep {
  title: string;
  action: string;
  tip: string;
}

export interface ProductGuide {
  productId: string;
  title: string;
  durationLabel: string;
  summary: string;
  steps: ProductGuideStep[];
  proTipHinglish: string;
}

export const PRODUCT_GUIDES: Record<string, ProductGuide> = {
  "sales-crm": {
    productId: "sales-crm",
    title: "Sales CRM & Meta Ads AI Setup",
    durationLabel: "3-min interactive guide",
    summary:
      "Add leads by voice, move deals across your pipeline, send trackable GST quotations, and train Meta Ads automatically with CAPI.",
    proTipHinglish:
      "Pro Tip: Mic icon dabakar Hinglish mein boliye — 'Amit Verma, Delhi, 1.5 lakh, kal 11 baje call' — lead 2 second mein fill ho jayegi!",
    steps: [
      {
        title: "Add Team Members (Unlimited & Free)",
        action: "Open /app → Team tab → Add every salesperson with their role. Turn ON Round-Robin so incoming leads auto-assign fairly.",
        tip: "Zero per-user fee — add 5 ya 50 staff, price same rahega.",
      },
      {
        title: "Capture Leads by Voice or Smart Paste",
        action: "Click '+ Add Lead' → speak in Hinglish (Voice AI) or paste a raw WhatsApp/IndiaMART message to auto-fill Name, Phone, City & Value.",
        tip: "Duplicate phone numbers are automatically blocked.",
      },
      {
        title: "Work the Kanban Pipeline & Calling Queue",
        action: "Use Pipeline & Leads to drag cards (or tap Next → on mobile). Switch to Power Calling Mode to dial + WhatsApp leads in 1 thumb.",
        tip: "Hot/Warm/Cold score automatically highlights buyers ready to close.",
      },
      {
        title: "Send Live Trackable GST Quotations",
        action: "Inside any lead or Quotes tab → create GST quotation → copy the live link & send on WhatsApp. You see view count & buyer approval live.",
        tip: "Buyer quote open karte hi turant call karo — closing double hoti hai!",
      },
      {
        title: "Connect Meta Ads 2-Way Lead Sync (CAPI)",
        action: "Open Lead Capture tab → paste Meta Dataset/Pixel ID & Access Token + Webhook URL. Every Demo/Won stage trains Meta to bring higher quality leads.",
        tip: "Test pehle 'Simulate Incoming Meta Ad Lead' button se 30 second mein karo.",
      },
    ],
  },
  "whatsapp-automation": {
    productId: "whatsapp-automation",
    title: "WhatsApp Auto Follow-up Guide",
    durationLabel: "2-min interactive guide",
    summary:
      "Send Day-1 personalized Hinglish/English WhatsApp messages with zero API wait, and plug in official Meta Cloud API whenever ready.",
    proTipHinglish:
      "Pro Tip: Pehle din se 1-click Hinglish templates chalao — Meta API approval ka wait karne ki bilkul zaroorat nahi hai!",
    steps: [
      {
        title: "Open Any Lead Inside Sales CRM",
        action: "Go to /app → Pipeline & Leads → tap any lead card to open the detail drawer.",
        tip: "Works smoothly on both mobile and desktop WhatsApp Web.",
      },
      {
        title: "Pick Your Tone & Language",
        action: "Choose Polite, Value, or Urgent template in Hinglish or English — customer name & deal value auto-fill.",
        tip: "Short, friendly Hinglish messages get the fastest replies in India.",
      },
      {
        title: "Send in 1 Click & Auto-Log",
        action: "Tap Send on WhatsApp — the chat opens pre-filled and CRM logs the follow-up on the lead timeline automatically.",
        tip: "Owner can verify who actually followed up without checking staff phones.",
      },
      {
        title: "Follow Up on Quote Opens",
        action: "Whenever a buyer views your live GST quote, open the lead and send the 'Quote Follow-up' template immediately.",
        tip: "Best time to call or ping is within 5 minutes of a quote view.",
      },
      {
        title: "Scale to Official Meta Cloud API",
        action: "When ready for 24×7 automated Day 1 / Day 3 / Day 7 drips, toggle Auto-Welcome inside Lead Capture / WhatsApp settings.",
        tip: "Meta charges are paid directly at actuals — zero hidden markup.",
      },
    ],
  },
  "ai-sales-bot": {
    productId: "ai-sales-bot",
    title: "AI Website Sales Bot Setup",
    durationLabel: "3-min interactive guide",
    summary:
      "Launch a floating chat bubble (<script>) or inline embed on your website — trained on prices, benefits, loss-without-buying ROI & Hinglish Voice.",
    proTipHinglish:
      "Pro Tip: Apni website ke header/footer mein sirf 1-line `<script>` paste karo — Intercom jaisa bottom-right floating AI salesperson turant live!",
    steps: [
      {
        title: "Pick Your Industry Preset (1 Click)",
        action: "Open /bot-app → Bot Builder → select Real Estate, Agency, Clinic, Coaching, Hotel, or B2B to auto-load products & objections.",
        tip: "Zero blank-page tension — 30 second mein realistic sales bot ready!",
      },
      {
        title: "Add Prices, Benefits & 'Loss Without Buying'",
        action: "Edit each product with its exact ₹ price, key benefit, and what the buyer loses every month by delaying.",
        tip: "Consultative selling converts 2–3× better than plain FAQ replies.",
      },
      {
        title: "Configure Objection Rebuttal Playbook",
        action: "Add common buyer doubts like 'Price zyada hai' or 'Soch ke batata hoon' with persuasive ROI replies.",
        tip: "Gemini AI (when enabled) handles custom buyer phrasing automatically.",
      },
      {
        title: "Test Text + Hinglish Voice in Simulator",
        action: "Switch to Live AI Simulator → tap Mic or type 'Price zyada hai' → verify Discovery → Ready to Close flow.",
        tip: "Visitors can even toggle Spoken Audio Replies aloud!",
      },
      {
        title: "Paste 1-Line Floating Bubble Script",
        action: "Open Embed & Share tab → copy the 1-line `<script>` tag for WordPress/Shopify/Wix/HTML, or share /bot/live.",
        tip: "Push any captured hot lead straight to Sales CRM in 1 click!",
      },
    ],
  },
  "whatsapp-ai-bot": {
    productId: "whatsapp-ai-bot",
    title: "WhatsApp AI Auto-Closer Setup",
    durationLabel: "3-min interactive guide",
    summary:
      "Connect Meta WhatsApp Cloud API webhook so AI replies inside WhatsApp 24×7, run Click-to-WhatsApp Ads, and close hot buyers automatically.",
    proTipHinglish:
      "Pro Tip: Click-to-WhatsApp Ads chalao — customer 'Hi' bhejega aur raat 2 baje bhi AI exact rate, fayda & offer bhej kar booking lock karega!",
    steps: [
      {
        title: "Train Your WhatsApp Offers & Objections",
        action: "Open /whatsapp-bot-app → Bot Builder → set WhatsApp Business number, products, ₹ prices & objection replies.",
        tip: "Short crisp Hinglish answers convert fastest on WhatsApp.",
      },
      {
        title: "Test Inside Green WhatsApp Simulator",
        action: "Switch to Live Simulator → test buyer questions like 'Price zyada hai' or 'Demo book karna hai'.",
        tip: "Works immediately in sandbox mode with zero Meta wait.",
      },
      {
        title: "Generate Click-to-WhatsApp Ad Link",
        action: "Open WhatsApp Webhook & Ads tab → copy your pre-filled wa.me link for Facebook/Instagram Ads & broadcasts.",
        tip: "Higher reply rates than cold landing page forms.",
      },
      {
        title: "Connect Meta Cloud API Webhook",
        action: "Copy `/api/webhooks/whatsapp-bot` URL + verify token into Meta Developers → paste Phone Number ID & Access Token.",
        tip: "Meta verifies automatically in 2 seconds.",
      },
      {
        title: "Push Hot WhatsApp Buyers to CRM",
        action: "Open Captured Leads tab → follow up or click 'Push to Sales CRM' for team pipeline tracking.",
        tip: "Zero lost chats across staff phones!",
      },
    ],
  },
  "instagram-ai-bot": {
    productId: "instagram-ai-bot",
    title: "Instagram DM & Comment AI Setup",
    durationLabel: "3-min interactive guide",
    summary:
      "Turn viral Reel comments ('PRICE', 'LINK', 'DEMO') into instant public replies + persuasive AI Auto-DMs that capture buyer WhatsApp numbers.",
    proTipHinglish:
      "Pro Tip: Reel par bolo 'Comment PRICE for details' — AI comment ka reply bhi karega aur turant DM mein jaa kar offer close karega!",
    steps: [
      {
        title: "Add Keyword Triggers (PRICE / LINK / DEMO)",
        action: "Open /instagram-bot-app → IG Triggers & Webhook tab → create keywords with public comment reply & DM opener.",
        tip: "Different Reels ke liye alag keywords bana sakte ho.",
      },
      {
        title: "Test Reel Comment → Auto-DM Simulator",
        action: "Type 'PRICE please' in the live simulator to preview BOTH the public reply and the instant AI DM closer message.",
        tip: "Verify tone before going live on viral Reels.",
      },
      {
        title: "Connect Instagram Webhook",
        action: "Copy `/api/webhooks/instagram-bot` URL + verify token into your Meta App Instagram Webhooks.",
        tip: "Handles 1,000+ comments simultaneously during viral spikes.",
      },
      {
        title: "Add Bio & Story Closer Link",
        action: "Copy `/bot/live?channel=instagram` and paste in your Instagram Bio or Story link sticker.",
        tip: "Converts profile visitors 24×7 without DM staff.",
      },
      {
        title: "Sync Warm/Hot IG Leads to Sales CRM",
        action: "View every captured buyer in Captured Leads tab & push to CRM in 1 click.",
        tip: "Track exact salary saved vs hiring a DM executive.",
      },
    ],
  },
  "voice-qr-bot": {
    productId: "voice-qr-bot",
    title: "AI Voice & QR Counter Bot Setup",
    durationLabel: "2-min interactive guide",
    summary:
      "Place printable QR standees on counters, posters, visiting cards & expo stalls — walk-ins tap mic, speak Hinglish & hear spoken AI answers.",
    proTipHinglish:
      "Pro Tip: Showroom counter aur exhibition stall par QR standee rakh do — customer bol kar rate/offer poochega aur bot khud number le lega!",
    steps: [
      {
        title: "Set Business Offers & Hinglish Welcome",
        action: "Open /voice-bot-app → Bot Builder → load your industry preset and verify exact prices & offers.",
        tip: "Keep welcome line crisp so spoken replies sound natural.",
      },
      {
        title: "Test Hinglish Voice Mic + Audio Reply",
        action: "Open Live Simulator → turn Speaker ON → tap Mic and ask 'Price kya hai?' in Hindi/Hinglish.",
        tip: "No typing required for non-tech walk-in buyers.",
      },
      {
        title: "Create Location-Tagged QR Codes",
        action: "Open QR Standee Studio tab → add Reception Counter, Entrance Poster, Visiting Card, or Expo Stall.",
        tip: "Each QR automatically tags `?mode=voice&loc=...`.",
      },
      {
        title: "Download PNG or Print Standee",
        action: "Select any location → Download high-res QR PNG or click Print Standee right from browser.",
        tip: "Zero app install needed for customers scanning with phone camera.",
      },
      {
        title: "Track Walk-In Leads & Push to CRM",
        action: "Review every scanned lead in Captured Leads tab and push hot buyers to Sales CRM.",
        tip: "Replaces idle brochure racks with an active 24×7 closer.",
      },
    ],
  },
  "qr-checkin": {
    productId: "qr-checkin",
    title: "QR Check-In & Smart Pass Guide",
    durationLabel: "2-min interactive guide",
    summary:
      "Generate party/event QR passes, track advance & pending balance at the gate, run hotel self check-in, and shield Google reviews.",
    proTipHinglish:
      "Pro Tip: Advance booking walon ke liye 'Unsettled (Advance Paid)' select karo — gate scanner par amber alert aur pending ₹ turant dikh jayega!",
    steps: [
      {
        title: "Create Event or Party Passes",
        action: "Open /qr-app → Create Pass (single or Bulk Paste CSV) with guest name, phone & ticket count.",
        tip: "Use optional 'Total, Advance' columns to auto-calculate pending gate balance.",
      },
      {
        title: "Share Digital QR Pass on WhatsApp",
        action: "Tap the WhatsApp button on any pass to send a live digital ticket link (/pass/...) with QR & balance status.",
        tip: "Guests don't need to install any app to show their ticket.",
      },
      {
        title: "Scan at the Gate (Anti-Duplicate)",
        action: "Switch to Door Scanner on any phone camera. Valid passes turn green; reused screenshots trigger an immediate red duplicate alert.",
        tip: "Pending payments show an amber gate banner with 'Collect ₹ & Check In'.",
      },
      {
        title: "Hotel QR Check-In / Check-Out",
        action: "Print your Hotel QR standee for guests to upload details & mark check-in/out directly from their mobile.",
        tip: "Front-desk rush aur paper register dono khatam!",
      },
      {
        title: "Smart Google Review Shield",
        action: "Share your Review QR link — 4–5★ happy guests go to Google Reviews; 1–3★ complaints stay private in your dashboard.",
        tip: "Rating smoothly grows while issues get solved privately.",
      },
    ],
  },
  attendance: {
    productId: "attendance",
    title: "Smart Attendance & Leave Guide",
    durationLabel: "3-min interactive guide",
    summary:
      "Set branch GPS geo-fences, capture selfie punch-ins, run a reception PIN kiosk, track staff advances, and export salary slips.",
    proTipHinglish:
      "Pro Tip: Ek reception tablet ya saste phone par Kiosk PIN Mode chala do — koi expensive biometric machine lene ki zaroorat nahi!",
    steps: [
      {
        title: "Add Branches & Geo-Fence Radius",
        action: "Open /attendance-app → Staff & Branches → add office/shop GPS coordinates & allowed radius (e.g., 100m).",
        tip: "Multi-branch businesses can track every location in one view.",
      },
      {
        title: "Add Staff & Monthly Salaries",
        action: "Enter each employee's name, phone, branch, shift time, Kiosk PIN & monthly CTC.",
        tip: "Optional '3 Lates = ½ Day' deduction rule saves manual calculation.",
      },
      {
        title: "Selfie + GPS Punch-In (Zero Proxy)",
        action: "Staff open Punch-In tab on their phone → live camera selfie + GPS check blocks out-of-range fake punches automatically.",
        tip: "No biometric thumb failure in dusty/kitchen/factory environments.",
      },
      {
        title: "Track Leaves & Staff Advance Khata",
        action: "Approve/reject leaves in 1 tap and log mid-month salary advances so deductions happen automatically at month-end.",
        tip: "Zero end-of-month arguments with staff.",
      },
      {
        title: "Generate Salary Slips & CSV",
        action: "Open Payroll tab → verify net payable → download CSV or share 1-click printable PDF salary slip link on WhatsApp.",
        tip: "Check the 10 AM Owner Summary every morning for instant absentees.",
      },
    ],
  },
  hrm: {
    productId: "hrm",
    title: "HRM & Team Tasks Guide",
    durationLabel: "3-min interactive guide",
    summary:
      "Delegate tasks by Hinglish voice, run recurring daily SOP checklists, track employee accountability scores, and issue HR letters in 1 click.",
    proTipHinglish:
      "Pro Tip: Roz subah Mic dabao aur bolo 'Rahul ko kal 5 baje tak client invoice bhejne bolo' — task auto-assign aur WhatsApp nudge ready!",
    steps: [
      {
        title: "Delegate Tasks via Hinglish Voice",
        action: "Open /hrm-app → Tasks tab → speak task, assignee & deadline naturally. Send 1-click WhatsApp nudge anytime.",
        tip: "Every pending task stays visible until marked done with proof.",
      },
      {
        title: "Activate Recurring Checklists & SOPs",
        action: "Open Checklists tab → load ready SOP templates (Opening, Closing, Sales Follow-up) so daily work never depends on memory.",
        tip: "Great for retail stores, offices, clinics & multi-branch teams.",
      },
      {
        title: "Check Accountability Scoreboard",
        action: "Overview tab calculates live 0–100% on-time score per employee plus generates a 7 PM Owner Digest.",
        tip: "Rewards top performers transparently based on real task data.",
      },
      {
        title: "Generate Printable HR Letters (PDF)",
        action: "Open HR Letters tab → pick Offer, Appointment, Warning, or Experience letter → customize & share/print PDF instantly.",
        tip: "No Word formatting headaches — always crisp & consistent.",
      },
      {
        title: "Track Assets, KYC & Expense Claims",
        action: "Log laptops/SIMs/keys issued to staff for clean exit handovers, store onboarding KYC, and approve team expense claims.",
        tip: "Never lose company hardware when an employee resigns.",
      },
    ],
  },
  "restaurant-software": {
    productId: "restaurant-software",
    title: "Restaurant AI & POS Guide",
    durationLabel: "3-min interactive guide",
    summary:
      "Run fast GST billing, visual table map, zero-commission QR ordering, live kitchen display (KDS), stock/wastage log & anti-theft galla match.",
    proTipHinglish:
      "Pro Tip: Table QR standee print karke har table par rakh do — customer khud order dalega aur KOT seedha Kitchen Screen par baj jayega!",
    steps: [
      {
        title: "Configure Tables & Menu Items",
        action: "Open /restaurant-app → review your 8-table floor map and menu. Use 1-tap 'Sold Out' whenever a dish runs out.",
        tip: "Guests scanning QR menu immediately see updated availability.",
      },
      {
        title: "Take Orders with Indian KOT Tags",
        action: "Tap any table → add items with Jain, Less Spicy, Extra Cheese tags + Smart Upsell suggestions → send straight to KDS.",
        tip: "Shift tables or split bills in 1 click during busy weekend rush.",
      },
      {
        title: "Live Kitchen Display (Zero Hardware)",
        action: "Open KDS tab on any spare phone or tablet inside the kitchen. Chefs mark Preparing → Ready without paper slips.",
        tip: "Saves printer paper and cuts order mix-ups.",
      },
      {
        title: "Dynamic Exact-Amount UPI Bill QR",
        action: "Generate GST bill (/bill/...) with exact-amount UPI QR, Cash/Card/Split/Udhaar options, and Google Review Shield link.",
        tip: "Customers scan & pay exact bill — zero typing errors!",
      },
      {
        title: "Nightly Stock, Wastage & Galla Match",
        action: "Log raw stock wastage, manage regular customer loyalty/udhaar khata, and match Cash vs System at closing with 11 PM digest.",
        tip: "Instant anti-theft audit alerts protect daily profits.",
      },
    ],
  },
  "hotel-management": {
    productId: "hotel-management",
    title: "Hotel Management Suite (PMS) Guide",
    durationLabel: "3-min interactive guide",
    summary:
      "Manage visual Room Rack, 7-day Tape Chart, Smart Paste OTA bookings, hourly stays, wedding blocks, GST folio, UPI QR & Google Review Shield.",
    proTipHinglish:
      "Pro Tip: MMT/Booking.com ka confirmation SMS copy karke 'Smart Paste' mein daal do — booking, dates & amount auto-fill ho jayenge!",
    steps: [
      {
        title: "Set Rooms & Season Rates",
        action: "Open /hotel-app → Room Rack tab → view Clean / Occupied / Dirty rooms and toggle Regular / Weekend / Peak rates in 1 tap.",
        tip: "Track how much OTA commission you save with direct bookings.",
      },
      {
        title: "Smart Paste OTA & Hourly Stays",
        action: "In Bookings tab → paste MakeMyTrip/Goibibo/Booking.com SMS to auto-create booking, or book 3h/6h hourly micro-stays.",
        tip: "Export free .ics iCal calendar link to sync room availability across channels.",
      },
      {
        title: "Wedding & Group Blocks + Housekeeping",
        action: "Reserve multiple rooms under one Wedding/Corporate group block, and track room cleaning & Lost & Found items.",
        tip: "Reception & housekeeping stay aligned without constant phone calls.",
      },
      {
        title: "Digital KYC, Form-C & Agent Khata",
        action: "Record guest ID KYC with Foreigner Form-C red alerts, export Police CSV, and track Travel Agent / Auto Driver commissions.",
        tip: "Compliance-ready records in seconds instead of bulky registers.",
      },
      {
        title: "GST Folio + Review Shield + Night Audit",
        action: "Open any guest Folio (/folio/...) for auto CGST/SGST slab (12%/18%), B2B GSTIN, exact UPI QR & built-in Google Review Shield.",
        tip: "4–5★ guests go to Google Reviews; 1–3★ complaints stay private for instant recovery.",
      },
    ],
  },
};

export function getContextQuickQuestions(
  pathname: string,
  lang: "hinglish" | "en"
): string[] {
  const pid = getProductIdFromPath(pathname);
  if (pid === "ai-sales-bot") {
    return lang === "hinglish"
      ? [
          "AI Sales Bot meri team ki salary kaise bachayega?",
          "Bot apni website & WhatsApp par kaise lagayein?",
          "Price zyada laga to kya fayda?",
          "7-day free trial kaise start karein?",
        ]
      : [
          "How does AI Sales Bot replace extra reps?",
          "How to embed on website & WhatsApp?",
          "Show ROI & pricing plans",
          "Start 7-day free trial",
        ];
  }
  if (pid === "sales-crm" || pid === "whatsapp-automation") {
    return lang === "hinglish"
      ? [
          "Meta Ads se CRM kaise jodein?",
          "Voice se lead kaise add karein?",
          "Live quotation kaise bhejein?",
          "Pricing aur trial kya hai?",
        ]
      : [
          "How do I connect Meta Ads & CAPI?",
          "How does Voice-to-CRM work?",
          "How to send trackable quotations?",
          "Explain pricing & free trial",
        ];
  }
  if (pid === "qr-checkin") {
    return lang === "hinglish"
      ? [
          "Pending payment alert kaise lagayein?",
          "Gate scanner duplicate pakdega?",
          "Review Shield kaise kaam karta hai?",
          "Pricing kya hai?",
        ]
      : [
          "How to set advance/pending payment?",
          "How does anti-duplicate scan work?",
          "How does Google Review Shield work?",
          "Show pricing plans",
        ];
  }
  if (pid === "attendance") {
    return lang === "hinglish"
      ? [
          "Selfie + GPS attendance kaise set karein?",
          "Reception Kiosk PIN mode kya hai?",
          "Salary slip PDF kaise banayein?",
          "Pricing kya hai?",
        ]
      : [
          "How to set GPS geo-fence?",
          "How does Kiosk PIN mode work?",
          "How to generate salary slips?",
          "Show pricing plans",
        ];
  }
  if (pid === "hrm") {
    return lang === "hinglish"
      ? [
          "Voice se task kaise dein?",
          "HR letter PDF kaise banayein?",
          "Accountability score kya hai?",
          "Pricing kya hai?",
        ]
      : [
          "How does Voice-to-Task work?",
          "How to generate HR letters?",
          "How is accountability scored?",
          "Show pricing plans",
        ];
  }
  if (pid === "restaurant-software") {
    return lang === "hinglish"
      ? [
          "Table QR menu kaise set karein?",
          "Kitchen Display (KDS) kaise chalayein?",
          "UPI bill aur galla match kya hai?",
          "Pricing kya hai?",
        ]
      : [
          "How to setup QR table menu?",
          "How does Live KDS work?",
          "Explain UPI bill & galla match",
          "Show pricing plans",
        ];
  }
  if (pid === "hotel-management") {
    return lang === "hinglish"
      ? [
          "MMT / Booking.com SMS kaise paste karein?",
          "Hourly stay aur Wedding block kya hai?",
          "Google Review Shield kaise kaam karta hai?",
          "Pricing kya hai?",
        ]
      : [
          "How to import OTA bookings?",
          "How do hourly stays & blocks work?",
          "How does Bill-End Review Shield work?",
          "Show pricing plans",
        ];
  }
  return lang === "hinglish"
    ? [
        "Mere business ke liye kaunsa software sahi hai?",
        "7-day free trial kaise start karein?",
        "Pricing aur monthly/annual billing kya hai?",
        "Kya credit card zaroori hai?",
      ]
    : [
        "Which software fits my business?",
        "How do I start the 7-day free trial?",
        "Explain pricing & annual billing",
        "Is a credit card required for trial?",
      ];
}

export interface AiReply {
  answer: string;
  steps?: string[];
  actions?: { label: string; href: string }[];
}

export function generateAiAssistantReply(
  query: string,
  pathname: string,
  lang: "hinglish" | "en",
  products: ProductItem[],
  plans: PricingPlan[]
): AiReply {
  const q = query.toLowerCase();
  const isHi = lang === "hinglish";
  const crmPlan =
    plans.find((p) => p.productId === "sales-crm" && p.id === "growth") ||
    plans.find((p) => p.id === "growth") ||
    plans[0];
  const monthlyEq = crmPlan ? Math.round(crmPlan.annualPrice / 12) : 2083;
  const annualAmt = crmPlan ? crmPlan.annualPrice : 24999;

  // Off-topic guardrail (keep AI strictly focused on selling our products & growing their business)
  if (
    q.includes("cricket") ||
    q.includes("match") ||
    q.includes("movie") ||
    q.includes("weather") ||
    q.includes("joke") ||
    q.includes("python") ||
    q.includes("bubble sort") ||
    q.includes("javascript code") ||
    q.includes("recipe") ||
    q.includes("politics") ||
    q.includes("election") ||
    q.includes("poem") ||
    q.includes("story") ||
    q.includes("homework") ||
    q.includes("bollywood")
  ) {
    return {
      answer: isHi
        ? "Haha, main sirf aapke business ko grow karne aur har mahine ₹25,000+ bachane mein madad karne ke liye bana hoon! Bataiye — aapka business kis category mein hai? Main best software + exact ROI dikha deta hoon."
        : "I'm dedicated exclusively to helping you grow your business, stop revenue leakage, and pick the right software from our suite! What type of business do you run?",
      steps: isHi
        ? [
            "Missed leads & slow follow-ups → Sales CRM + WhatsApp AI",
            "Bina sales team lagaye 24×7 closing → AI Sales Closer Bot",
            "Staff attendance / proxy / task miss → Smart Attendance & HRM",
            "Cafe / Restaurant / Hotel / Events → POS, PMS & QR Check-In",
          ]
        : [
            "Missed leads & slow follow-ups → Sales CRM + WhatsApp AI",
            "24×7 sales without hiring extra reps → AI Sales Closer Bot",
            "Staff tracking & daily SOPs → Smart Attendance & HRM",
            "Cafe / Restaurant / Hotel / Events → POS, PMS & QR Check-In",
          ],
      actions: [
        { label: isHi ? "7-Day Free Trial (No Card)" : "Start 7-Day Free Trial", href: "/signup" },
        { label: isHi ? "Saare Plans Dekhein" : "View Pricing", href: "/pricing" },
      ],
    };
  }

  // Objection Handling (Too expensive / delay / loss / ROI / benefits)
  if (
    q.includes("mehenga") ||
    q.includes("expensive") ||
    q.includes("zyada") ||
    q.includes("budget") ||
    q.includes("soch ke") ||
    q.includes("baad me") ||
    q.includes("loss") ||
    q.includes("nuksan") ||
    q.includes("fayda") ||
    q.includes("benefit") ||
    q.includes("why buy") ||
    q.includes("kyu lu")
  ) {
    return {
      answer: isHi
        ? `Honest math dekhiye: Ek mahine mein agar sirf 2 leads missed follow-up ya late reply ki wajah se haath se nikal gayi, to ₹20,000–₹60,000 ka seedha loss hota hai! Hamara poora unlimited-user software usse 10× sasta padta hai (~₹${monthlyEq.toLocaleString("en-IN")}/mo billed annually + GST) — aur extra sales rep salary (₹25k+/mo) bhi bachti hai.`
        : `Do the quick math: losing just 2 deals a month to slow follow-ups or staff gaps costs ₹20,000–₹60,000+. Our unlimited-user suite starts around ~₹${monthlyEq.toLocaleString("en-IN")}/mo (billed annually + GST) — saving you 10× more while eliminating per-seat CRM taxes and extra hiring.`,
      steps: isHi
        ? [
            "Bina software: 40–60% leads late reply se cold ho jaati hain + ₹800–₹3,000/user extra CRM tax.",
            "Saath mein: 5-second WhatsApp reply, Hinglish Voice AI, trackable GST quotes & 24×7 AI Sales Bot.",
            "Coupon LAUNCH20 se annual Growth plan par flat 20% OFF milta hai!",
            "Risk bilkul zero: pehle 7-Day Free Trial (No Credit Card) chala kar khud result dekhein.",
          ]
        : [
            "Cost of waiting: 40–60% leads cool off without instant follow-up + legacy per-seat fees.",
            "With us: 5-sec WhatsApp reply, Hinglish Voice AI, live quote tracking & 24×7 AI Sales Bot.",
            "Save 20% OFF annual Growth plans with coupon LAUNCH20.",
            "Zero risk: test for 7 full days free with no credit card required.",
          ],
      actions: [
        { label: isHi ? "Free 7-Day Trial Start Karein" : "Start Free 7-Day Trial", href: "/signup" },
        { label: isHi ? "LAUNCH20 Pricing Dekhein" : "View Plans & LAUNCH20", href: "/pricing" },
      ],
    };
  }

  // AI Sales Closer Bot Suite (Website / WhatsApp / Instagram / Voice & QR)
  if (q.includes("instagram") || q.includes("reel") || q.includes("comment") || q.includes("manychat") || q.includes("dm")) {
    return {
      answer: isHi
        ? "Instagram DM & Comment AI aapke viral Reels ko sales machine bana deta hai! Follower 'PRICE' ya 'LINK' comment karta hai → AI public reply + instant Auto-DM bhej kar objection handle karta hai aur WhatsApp number capture kar leta hai!"
        : "Instagram DM & Comment AI turns viral Reel comments (PRICE, LINK, DEMO) into instant public replies + AI Auto-DMs that handle objections and capture WhatsApp numbers 24×7.",
      steps: PRODUCT_GUIDES["instagram-ai-bot"].steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "Instagram AI Trial Start Karein" : "Start IG AI Bot Trial", href: "/signup?product=instagram-ai-bot" },
        { label: isHi ? "Instagram AI Bot Dekhein" : "Explore IG AI Bot", href: "/instagram-ai-bot" },
      ],
    };
  }

  if (q.includes("voice bot") || q.includes("counter") || q.includes("standee") || q.includes("stall") || q.includes("bol kar")) {
    return {
      answer: isHi
        ? "AI Voice & QR Counter Bot offline showrooms, clinics, visiting cards aur expo stalls ke liye bana hai! Walk-in customer QR scan karke Hindi/Hinglish mein bol kar sawaal poochta hai aur AI voice + text dono mein jawab de kar booking close karta hai!"
        : "AI Voice & QR Counter Bot turns counters, posters, visiting cards & expo stalls into 24×7 AI salespeople with multi-location QR standees and Hindi/Hinglish Voice Mic + spoken replies.",
      steps: PRODUCT_GUIDES["voice-qr-bot"].steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "Voice & QR Bot Trial Start Karein" : "Start Voice & QR Trial", href: "/signup?product=voice-qr-bot" },
        { label: isHi ? "Live Voice QR Demo" : "Try Voice QR Demo", href: "/bot/live?mode=voice&loc=counter" },
      ],
    };
  }

  if (
    q.includes("whatsapp bot") ||
    q.includes("whatsapp ai") ||
    q.includes("click to whatsapp") ||
    q.includes("auto closer")
  ) {
    return {
      answer: isHi
        ? "WhatsApp AI Auto-Closer seedha WhatsApp ke andar 24×7 sales close karta hai! Meta Cloud API webhook + Click-to-WhatsApp Ad link builder + Green WhatsApp simulator ready hai — midnight enquiries ab kabhi miss nahi hongi!"
        : "WhatsApp AI Auto-Closer replies and closes buyers directly inside WhatsApp 24×7 with Meta Cloud API webhook, Click-to-WhatsApp Ad links, and Gemini AI objection handling.",
      steps: PRODUCT_GUIDES["whatsapp-ai-bot"].steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "WhatsApp AI Bot Trial Start Karein" : "Start WA AI Bot Trial", href: "/signup?product=whatsapp-ai-bot" },
        { label: isHi ? "Explore WA AI Bot" : "Explore WA AI Bot", href: "/whatsapp-ai-bot" },
      ],
    };
  }

  if (
    q.includes("sales bot") ||
    q.includes("sell bot") ||
    q.includes("closer bot") ||
    q.includes("chatbot") ||
    q.includes("ai bot") ||
    q.includes("bina team") ||
    q.includes("team nahi") ||
    q.includes("24x7 sales")
  ) {
    return {
      answer: isHi
        ? "Humne AI Sales Closer ke 4 dedicated standalone products bana diye hain — har channel ke liye alag! Website Floating Bubble (<script>), WhatsApp Auto-Closer, Instagram Reel/DM AI, aur Voice & QR Counter Bot!"
        : "We offer 4 dedicated AI Sales Closer products — one for every channel: Website Floating Bubble (<script>), WhatsApp Auto-Closer, Instagram Reel/DM AI, and Voice & QR Counter Bot!",
      steps: PRODUCT_GUIDES["ai-sales-bot"].steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "Website AI Bot Trial" : "Website AI Bot Trial", href: "/signup?product=ai-sales-bot" },
        { label: isHi ? "Live Bot Demo" : "Try Live Bot Demo", href: "/bot/live" },
      ],
    };
  }

  // Trial / Credit Card
  if (
    q.includes("trial") ||
    q.includes("credit card") ||
    q.includes("free") ||
    q.includes("card zaroori") ||
    q.includes("start")
  ) {
    return {
      answer: isHi
        ? "Aapko 7-Day Free Trial ke liye koi credit card ya payment nahi dena hai! Bas apne details bharo aur turant dashboard mein software use karna shuru karo."
        : "No credit card or payment is required for the 7-Day Free Trial! Sign up with your basic business details and start using your workspace immediately.",
      steps: isHi
        ? [
            "Website par apna software choose karein aur 'Start 7-Day Free Trial' dabayein.",
            "Name, Email, WhatsApp No., Business Name, City aur Industry fill karein.",
            "Sign up hote hi aap seedha Customer Dashboard (/dashboard) mein aa jayenge.",
            "Har software ke saath Setup Video + 5-step guide + AI Guide ready milega.",
          ]
        : [
            "Pick your software on the website and click 'Start 7-Day Free Trial'.",
            "Enter Name, Email, WhatsApp No., Business Name, City & Industry.",
            "You land straight inside your Customer Dashboard (/dashboard).",
            "Every unlocked software includes Setup Video + 5-step guide + 24×7 AI Guide.",
          ],
      actions: [
        { label: isHi ? "7-Day Free Trial Start Karein" : "Start 7-Day Free Trial", href: "/signup" },
        { label: isHi ? "My Dashboard" : "My Dashboard", href: "/dashboard" },
      ],
    };
  }

  // Pricing / Billing / GST / Auto-pay
  if (
    q.includes("price") ||
    q.includes("pricing") ||
    q.includes("cost") ||
    q.includes("plan") ||
    q.includes("gst") ||
    q.includes("bill") ||
    q.includes("kitna") ||
    q.includes("rupay") ||
    q.includes("auto") ||
    q.includes("discount") ||
    q.includes("coupon")
  ) {
    const activeProd = products.find((p) => p.id === getProductIdFromPath(pathname));
    const pPlans = activeProd
      ? plans.filter((pl) => pl.productId === activeProd.id)
      : [];
    const sample = pPlans[0] || crmPlan;
    const eq = sample ? Math.round(sample.annualPrice / 12) : monthlyEq;
    const yr = sample ? sample.annualPrice : annualAmt;
    return {
      answer: isHi
        ? `Har plan mein Unlimited Users include hote hain (per-seat tax nahi!). Pricing monthly equivalent mein dikhti hai (jaise ~₹${eq.toLocaleString("en-IN")}/mo), billing annually (₹${yr.toLocaleString("en-IN")}/yr + 18% GST) hoti hai, aur Credit Card / UPI Auto-Pay ready hai.`
        : `Every plan includes Unlimited Team Users (zero per-seat tax). Prices are shown as monthly equivalents (e.g. ~₹${eq.toLocaleString("en-IN")}/mo), billed annually (₹${yr.toLocaleString("en-IN")}/yr + 18% GST) with Credit Card & UPI Auto-Pay readiness.`,
      steps: isHi
        ? [
            "Pehle 7-day free trial bilkul free try karein (zero card).",
            "Launch coupon LAUNCH20 use karke eligible Growth annual plan par 20% OFF le sakte hain.",
            "Har purchase par proper GST Tax Invoice milta hai.",
          ]
        : [
            "Try free for 7 days first — zero credit card needed.",
            "Apply coupon LAUNCH20 on eligible annual Growth plans for 20% OFF.",
            "Receive a proper GST-compliant tax invoice for every purchase.",
          ],
      actions: [
        { label: isHi ? "Saare Plans Dekhein" : "View All Pricing", href: "/pricing" },
        { label: isHi ? "Free Trial Start Karein" : "Start Free Trial", href: "/signup" },
      ],
    };
  }

  // Meta Ads / CAPI / Lead Sync
  if (
    q.includes("meta") ||
    q.includes("facebook") ||
    q.includes("instagram") ||
    q.includes("capi") ||
    q.includes("ads") ||
    q.includes("pixel")
  ) {
    return {
      answer: isHi
        ? "Sales CRM mein 2-Way Meta Ads Lead Sync + Conversions API (CAPI for CRM) built-in hai! Ads se aayi leads seedha CRM mein aati hain, aur jab staff lead ko Demo ya Won karta hai, CRM encrypted (SHA-256) signal Meta ko wapas bhejta hai taaki Meta behtar quality leads laaye."
        : "Sales CRM includes built-in 2-Way Meta Ads Lead Sync + Conversions API (CAPI for CRM). Ad leads land directly in CRM, and stage changes (Demo / Won) send SHA-256 hashed signals back to Meta to improve lead quality.",
      steps: isHi
        ? [
            "/app → Lead Capture tab kholein.",
            "Meta Events Manager se Dataset/Pixel ID aur free Access Token paste karein.",
            "CRM ka Webhook URL + Verify Token Meta App (ya Zapier/Pabbly) mein daalein.",
            "'Simulate Incoming Meta Ad Lead' dabakar 30 second mein test karein!",
          ]
        : [
            "Open /app → Lead Capture tab.",
            "Paste your Meta Dataset/Pixel ID and free Access Token from Events Manager.",
            "Copy CRM's Webhook URL + Verify Token into Meta App (or Zapier/Pabbly).",
            "Click 'Simulate Incoming Meta Ad Lead' to verify in 30 seconds!",
          ],
      actions: [{ label: isHi ? "Sales CRM Kholein" : "Open Sales CRM", href: "/app" }],
    };
  }

  // Hotel / Resort / Room / OTA
  if (
    q.includes("hotel") ||
    q.includes("resort") ||
    q.includes("room") ||
    q.includes("ota") ||
    q.includes("mmt") ||
    q.includes("booking.com") ||
    q.includes("folio") ||
    q.includes("hourly") ||
    q.includes("wedding block")
  ) {
    return {
      answer: isHi
        ? "Aapke liye Hotel Management Suite (PMS) sabse best hai! Ismein Room Rack, 7-Day Tape Chart, Smart Paste OTA SMS importer (MMT/Booking.com), Hourly 3h/6h Stays, Wedding Blocks, Form-C Red Alert, GST Folio + UPI QR aur Bill-End Google Review Shield sab included hai."
        : "Our Hotel Management Suite (PMS) is ideal for you — with Room Rack, 7-Day Tape Chart, Smart Paste OTA booking importer (MMT/Booking.com), Hourly Stays, Wedding Blocks, Form-C alerts, GST Folio + UPI QR, and built-in Google Review Shield.",
      steps: PRODUCT_GUIDES["hotel-management"].steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "Hotel Trial Start Karein" : "Start Hotel Trial", href: "/signup?product=hotel-management" },
        { label: isHi ? "Open Hotel App" : "Open Hotel App", href: "/hotel-app" },
      ],
    };
  }

  // Restaurant / Cafe / POS / KDS
  if (
    q.includes("restaurant") ||
    q.includes("cafe") ||
    q.includes("dhaba") ||
    q.includes("pos") ||
    q.includes("kds") ||
    q.includes("kitchen") ||
    q.includes("table") ||
    q.includes("menu") ||
    q.includes("galla")
  ) {
    return {
      answer: isHi
        ? "Restaurant AI & POS aapke cafe/restaurant ke liye perfect hai — fast GST billing, 8-table map, zero-commission QR Table Menu, Live Kitchen Display (KDS), Indian Jain/Spicy KOT tags, exact UPI QR bill aur anti-theft Galla Match ke saath!"
        : "Restaurant AI & POS is built for cafes and restaurants — fast GST billing, visual table map, zero-commission QR Table Menu, Live KDS, Jain/Spicy KOT tags, exact-amount UPI QR bills, and anti-theft cash drawer match.",
      steps: PRODUCT_GUIDES["restaurant-software"].steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "Restaurant Trial Start Karein" : "Start Restaurant Trial", href: "/signup?product=restaurant-software" },
        { label: isHi ? "Open Restaurant POS" : "Open Restaurant POS", href: "/restaurant-app" },
      ],
    };
  }

  // QR Check-In / Party / Event / Review Shield
  if (
    q.includes("qr") ||
    q.includes("party") ||
    q.includes("event") ||
    q.includes("pass") ||
    q.includes("ticket") ||
    q.includes("scanner") ||
    q.includes("review") ||
    q.includes("pending")
  ) {
    return {
      answer: isHi
        ? "QR Check-In & Smart Pass se aap party/wedding tickets, advance/pending payment gate alerts, hotel QR check-in/out aur Google Review Shield sab ek jagah chala sakte hain — duplicate screenshot turant red alert dega!"
        : "QR Check-In & Smart Pass handles event/party passes, advance/pending balance gate alerts, hotel QR check-in/out, and Google Review Shield — blocking reused screenshots immediately.",
      steps: PRODUCT_GUIDES["qr-checkin"].steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "QR Trial Start Karein" : "Start QR Trial", href: "/signup?product=qr-checkin" },
        { label: isHi ? "Open QR Check-In" : "Open QR Check-In", href: "/qr-app" },
      ],
    };
  }

  // Attendance / Selfie / GPS / Kiosk / Salary Slip
  if (
    q.includes("attendance") ||
    q.includes("selfie") ||
    q.includes("gps") ||
    q.includes("geo") ||
    q.includes("kiosk") ||
    q.includes("salary") ||
    q.includes("payroll") ||
    q.includes("leave") ||
    q.includes("punch")
  ) {
    return {
      answer: isHi
        ? "Smart Attendance & Leave bina mehangi biometric machine ke chalta hai! Selfie + GPS geo-fence punch-in, Reception Kiosk PIN Mode, Leave Approvals, Staff Advance Khata aur 1-click PDF Salary Slips included hain."
        : "Smart Attendance & Leave works with zero biometric hardware — featuring Selfie + GPS geo-fence punch-in, Reception Kiosk PIN mode, Leave approvals, Staff Advance Khata, and 1-click PDF salary slips.",
      steps: PRODUCT_GUIDES.attendance.steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "Attendance Trial Start Karein" : "Start Attendance Trial", href: "/signup?product=attendance" },
        { label: isHi ? "Open Attendance App" : "Open Attendance App", href: "/attendance-app" },
      ],
    };
  }

  // HRM / Tasks / Checklist / HR Letter
  if (
    q.includes("hrm") ||
    q.includes("task") ||
    q.includes("checklist") ||
    q.includes("sop") ||
    q.includes("offer letter") ||
    q.includes("hr letter") ||
    q.includes("accountability") ||
    q.includes("expense") ||
    q.includes("asset")
  ) {
    return {
      answer: isHi
        ? "HRM & Team Tasks se staff ko WhatsApp-first Hinglish Voice tasks dein, daily SOP checklists chalayein, live Accountability Score dekhein, 1-click HR letters PDF banayein aur assets/expenses track karein."
        : "HRM & Team Tasks combines Hinglish Voice-to-Task, recurring SOP checklists, live employee Accountability Scores, 1-click printable HR letters, company asset tracking, and expense claims.",
      steps: PRODUCT_GUIDES.hrm.steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "HRM Trial Start Karein" : "Start HRM Trial", href: "/signup?product=hrm" },
        { label: isHi ? "Open HRM App" : "Open HRM App", href: "/hrm-app" },
      ],
    };
  }

  // Sales CRM / Voice / Quote / WhatsApp
  if (
    q.includes("crm") ||
    q.includes("lead") ||
    q.includes("voice") ||
    q.includes("quote") ||
    q.includes("quotation") ||
    q.includes("whatsapp") ||
    q.includes("indiamart") ||
    q.includes("sales")
  ) {
    return {
      answer: isHi
        ? "Sales CRM & WhatsApp AI Indian MSMEs ke liye banaya gaya hai: Hinglish Voice-to-CRM, Live Trackable GST Quotations, IndiaMART & Meta Ads auto-capture, Power Calling Queue aur Unlimited Users flat pricing!"
        : "Sales CRM & WhatsApp AI is built for Indian MSMEs with Hinglish Voice-to-CRM, Live Trackable GST Quotations, IndiaMART & Meta Ads capture, Power Calling Queue, and Unlimited Users.",
      steps: PRODUCT_GUIDES["sales-crm"].steps.slice(0, 4).map((s) => `${s.title}: ${s.action}`),
      actions: [
        { label: isHi ? "CRM Trial Start Karein" : "Start CRM Trial", href: "/signup?product=sales-crm" },
        { label: isHi ? "Open Sales CRM" : "Open Sales CRM", href: "/app" },
      ],
    };
  }

  // Context-aware recommendation if user asks "which software" or general help
  const currentPid = getProductIdFromPath(pathname);
  if (currentPid && PRODUCT_GUIDES[currentPid]) {
    const g = PRODUCT_GUIDES[currentPid];
    return {
      answer: isHi
        ? `Aap abhi ${g.title} mein hain. Niche 5 quick steps hain jinse bina kisi call ke aap khud setup kar sakte hain:`
        : `You're viewing ${g.title}. Here are the quick self-serve steps to get started without waiting for a call:`,
      steps: g.steps.map((s) => `${s.title} — ${s.action}`),
      actions: [
        { label: isHi ? "My Dashboard Kholein" : "Open My Dashboard", href: "/dashboard" },
        { label: isHi ? "Saare Plans Dekhein" : "View Pricing", href: "/pricing" },
      ],
    };
  }

  return {
    answer: isHi
      ? "Main aapka 24×7 AI Business Guide hoon! Aapke business ke hisaab se best software choose kar sakta hoon, pricing samjha sakta hoon, aur step-by-step setup sikha sakta hoon:"
      : "I'm your 24×7 AI Business Guide! Pick the category that matches your business and I'll recommend the best software + setup guide:",
    steps: isHi
      ? [
          "Sales, Leads & Follow-ups (Agency, Real Estate, B2B) → Sales CRM & WhatsApp AI",
          "Office / Shop / Factory Staff → Smart Attendance & HRM Tasks",
          "Party, Wedding, Events & Reviews → QR Check-In & Smart Pass",
          "Cafe / Restaurant → Restaurant AI & POS | Hotel / Resort → Hotel Management PMS",
        ]
      : [
          "Sales, Leads & Follow-ups (Agency, Real Estate, B2B) → Sales CRM & WhatsApp AI",
          "Staff Tracking & Daily SOPs → Smart Attendance & HRM Tasks",
          "Events, Parties & Reviews → QR Check-In & Smart Pass",
          "Cafe / Restaurant → Restaurant AI & POS | Hotel / Resort → Hotel Management PMS",
        ],
    actions: [
      { label: isHi ? "7-Day Free Trial (No Card)" : "Start 7-Day Free Trial", href: "/signup" },
      { label: isHi ? "Pricing Dekhein" : "View Pricing", href: "/pricing" },
      { label: isHi ? "My Dashboard" : "My Dashboard", href: "/dashboard" },
    ],
  };
}
