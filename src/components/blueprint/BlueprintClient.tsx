"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Compass,
  IndianRupee,
  Lock,
  Printer,
  Sparkles,
  TrendingDown,
  Users,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import {
  BLUEPRINT_STORAGE_KEY,
  generateBusinessBlueprint,
  type BlueprintAnswers,
  type BlueprintResult,
  type BlueprintTeamSize,
  type DealValueTier,
  type MonthlyVolumeTier,
  type SalesHandlingMode,
  type SavedBlueprint,
} from "@/lib/blueprint-engine";
import { formatINR } from "@/lib/helpers";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductIcon } from "@/components/ProductIcon";

const BUSINESS_OPTIONS = [
  "Digital Marketing / Agency",
  "Real Estate / Builder",
  "Manufacturing / B2B Trader",
  "Retail Shop / Showroom",
  "Jewellery / Fashion / Boutique",
  "Salon / Beauty / Spa",
  "Gym / Fitness / Yoga Studio",
  "Clinic / Dental / Diagnostic",
  "Coaching / Education / Institute",
  "Solar / Hardware / Electronics",
  "CA / Legal / Consulting Firm",
  "Travel / Tour / Transport",
  "Hotel / Resort / Homestay",
  "Restaurant / Cafe / Cloud Kitchen",
  "Events / Wedding / Party Venue",
  "D2C Brand / E-commerce",
  "Other / My Own Business (Custom)",
];

const CHANNEL_OPTIONS = [
  "Meta / Google Ads",
  "Instagram Reels",
  "WhatsApp",
  "Website",
  "IndiaMART",
  "Walk-In / Offline",
];

const HEADACHE_OPTIONS = [
  "Missed follow-ups",
  "Late-night unplied leads",
  "Junk leads wasting telecaller time",
  "Fake attendance & staff accountability",
  "Manual billing / booking / OTA commission",
];

export function BlueprintClient() {
  const { state, auth, addEnquiry } = useAppStore();

  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<BlueprintAnswers>({
    businessType: "Digital Marketing / Agency",
    customBusinessType: "",
    dealValue: "20k_2l",
    monthlyVolume: "50_200",
    channels: ["Meta / Google Ads", "WhatsApp"],
    salesHandling: "owner_solo",
    teamSize: "1–5",
    headaches: ["Missed follow-ups"],
  });

  // 4-field Unlock Gate
  const [leadName, setLeadName] = useState("");
  const [leadBusiness, setLeadBusiness] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [gateError, setGateError] = useState("");

  useEffect(() => {
    if (auth.user && auth.customerAccess) {
      setLeadName(auth.customerAccess.ownerName || "");
      setLeadBusiness(auth.customerAccess.businessName || "");
      setLeadPhone(auth.customerAccess.phone || "");
      setLeadEmail(auth.user.email || "");
    }
  }, [auth.user, auth.customerAccess]);

  const result: BlueprintResult = generateBusinessBlueprint(
    answers,
    state.products,
    state.plans,
    state.brand.productUpdates || []
  );

  const persistBlueprint = (info: {
    name: string;
    businessName: string;
    phone: string;
    email: string;
  }) => {
    const saved: SavedBlueprint = {
      answers,
      lead: info,
      recommendedIds: result.recommendations.map((r) => r.product.id),
      verdictMode: result.verdict.mode,
      monthlyLeakageInr: result.roi.monthlyLeakageInr,
      createdAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(BLUEPRINT_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setGateError("");
    if (
      !leadName.trim() ||
      !leadBusiness.trim() ||
      leadPhone.replace(/\D/g, "").length < 10 ||
      !leadEmail.includes("@")
    ) {
      setGateError("Please enter valid Name, Business Name, 10-digit WhatsApp & Email.");
      return;
    }

    const info = {
      name: leadName.trim(),
      businessName: leadBusiness.trim(),
      phone: leadPhone.trim(),
      email: leadEmail.trim().toLowerCase(),
    };

    persistBlueprint(info);

    // Guaranteed Lead Capture in Owner Admin -> Leads & Waitlist
    addEnquiry({
      type: "Demo",
      product: `AI Blueprint: ${result.recommendations.map((r) => r.product.shortTitle).join(", ")}`,
      name: info.name,
      businessName: info.businessName,
      phone: info.phone,
      email: info.email,
      city: "",
      message: `Blueprint Unlocked | Business: ${result.businessLabel} | Deal: ${answers.dealValue} | Vol: ${answers.monthlyVolume} | Channels: ${answers.channels.join(", ")} | Verdict: ${result.verdict.aiPercent}% AI / ${result.verdict.humanPercent}% Telecaller | Est Leakage: ${formatINR(result.roi.monthlyLeakageInr)}/mo | Pain: ${answers.headaches.join(", ")}`,
    });

    setUnlocked(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleMulti = (field: "channels" | "headaches", val: string, max: number) => {
    setAnswers((prev) => {
      const cur = prev[field];
      if (cur.includes(val)) {
        return { ...prev, [field]: cur.length > 1 ? cur.filter((x) => x !== val) : cur };
      }
      if (cur.length >= max) {
        return { ...prev, [field]: [...cur.slice(1), val] };
      }
      return { ...prev, [field]: [...cur, val] };
    });
  };

  const nextFromStep7 = () => {
    if (auth.user && auth.customerAccess) {
      persistBlueprint({
        name: auth.customerAccess.ownerName || "Owner",
        businessName: auth.customerAccess.businessName || "My Business",
        phone: auth.customerAccess.phone || "",
        email: auth.user.email || "",
      });
      setUnlocked(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setStep(8);
  };

  const signupParams = new URLSearchParams();
  signupParams.set("products", result.recommendations.map((r) => r.product.id).join(","));
  if (leadName) signupParams.set("name", leadName);
  if (leadBusiness) signupParams.set("business", leadBusiness);
  if (leadPhone) signupParams.set("phone", leadPhone);
  if (leadEmail) signupParams.set("email", leadEmail);
  signupParams.set("industry", answers.businessType);
  signupParams.set("team", answers.teamSize);
  const signupHref = `/signup?${signupParams.toString()}`;

  const progressPct = unlocked ? 100 : Math.min(100, Math.round((step / 8) * 100));

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
        {/* Top Intro */}
        <div className="no-print text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-bold text-indigo-700">
            <Compass className="h-3.5 w-3.5" /> Free 60-Second AI Business Blueprint
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            {unlocked
              ? `Your Custom Automation Blueprint — ${leadBusiness || result.businessLabel}`
              : "Confused which software fits your business?"}
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            {unlocked
              ? "Honest AI vs Telecaller recommendation, live product stack, ROI math & 30-day rollout plan tailored specifically to your business."
              : "Answer 7 quick tap-to-select questions — get your personal automation flowchart, honest AI vs Telecaller verdict, and exact monthly ₹ leakage report."}
          </p>
        </div>

        {/* Progress Bar */}
        {!unlocked && (
          <div className="mx-auto mt-6 max-w-2xl">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
              <span>{step <= 7 ? `Question ${step} of 7` : "Final Step: Unlock Blueprint"}</span>
              <span>{progressPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="brand-bg h-full rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* INTERACTIVE 7 QUESTIONS + UNLOCK GATE */}
        {!unlocked && (
          <div className="mx-auto mt-6 max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
            {step === 1 && (
              <div>
                <h2 className="text-xl font-extrabold text-slate-950">
                  1. Aapka business kis type ka hai?
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {BUSINESS_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, businessType: opt }))}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                        answers.businessType === opt
                          ? "brand-bg border-transparent text-white shadow-sm"
                          : "border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {answers.businessType === "Other / My Own Business (Custom)" && (
                  <input
                    value={answers.customBusinessType || ""}
                    onChange={(e) =>
                      setAnswers((p) => ({ ...p, customBusinessType: e.target.value }))
                    }
                    placeholder="Apna business type likhein (e.g. Optical Shop, Modular Kitchen)"
                    className="mt-3 w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                )}
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="text-xl font-extrabold text-slate-950">
                  2. Average deal / order value kitna hota hai?
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Isse hum honestly batayenge ki Full AI Bot sahi hai ya Hybrid AI + Telecaller!
                </p>
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      { id: "under_2k", label: "Under ₹2,000", sub: "Fast walk-in / D2C / Food" },
                      { id: "2k_20k", label: "₹2,000 – ₹20,000", sub: "Salon / Clinic / Course / Hotel" },
                      { id: "20k_2l", label: "₹20,000 – ₹2 Lakh", sub: "Agency / B2B / Packages" },
                      { id: "2l_plus", label: "₹2 Lakh+", sub: "Real Estate / High-Ticket B2B" },
                    ] as Array<{ id: DealValueTier; label: string; sub: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, dealValue: opt.id }))}
                      className={`rounded-2xl border p-4 text-left transition ${
                        answers.dealValue === opt.id
                          ? "brand-bg border-transparent text-white shadow-md"
                          : "border-slate-200 bg-slate-50 text-slate-900 hover:border-indigo-300"
                      }`}
                    >
                      <p className="text-base font-extrabold">{opt.label}</p>
                      <p
                        className={`text-[11px] ${
                          answers.dealValue === opt.id ? "text-indigo-100" : "text-slate-500"
                        }`}
                      >
                        {opt.sub}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="text-xl font-extrabold text-slate-950">
                  3. Mahine mein kitni enquiries / customers aate hain?
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: "under_50", label: "Under 50 / mo" },
                      { id: "50_200", label: "50 – 200 / mo" },
                      { id: "200_1000", label: "200 – 1,000 / mo" },
                      { id: "1000_plus", label: "1,000+ / mo" },
                    ] as Array<{ id: MonthlyVolumeTier; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, monthlyVolume: opt.id }))}
                      className={`rounded-2xl border p-4 text-center text-sm font-extrabold transition ${
                        answers.monthlyVolume === opt.id
                          ? "brand-bg border-transparent text-white shadow-md"
                          : "border-slate-200 bg-slate-50 text-slate-900 hover:border-indigo-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <h2 className="text-xl font-extrabold text-slate-950">
                  4. Customers kahan se aate hain? (Select up to 4)
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {CHANNEL_OPTIONS.map((ch) => {
                    const active = answers.channels.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleMulti("channels", ch, 4)}
                        className={`rounded-2xl border p-3.5 text-left text-xs font-bold transition ${
                          active
                            ? "brand-bg border-transparent text-white shadow-sm"
                            : "border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 5 && (
              <div>
                <h2 className="text-xl font-extrabold text-slate-950">
                  5. Abhi sales &amp; enquiries kaun handle karta hai?
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      { id: "owner_solo", label: "Owner khud handle karte hain" },
                      { id: "telecallers_1_3", label: "1–3 Telecallers / Sales Staff" },
                      { id: "sales_team_4plus", label: "4+ Sales Team Members" },
                      { id: "whatsapp_excel", label: "WhatsApp groups & Excel sheets" },
                    ] as Array<{ id: SalesHandlingMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, salesHandling: opt.id }))}
                      className={`rounded-2xl border p-4 text-left text-xs font-bold transition ${
                        answers.salesHandling === opt.id
                          ? "brand-bg border-transparent text-white shadow-md"
                          : "border-slate-200 bg-slate-50 text-slate-900 hover:border-indigo-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 6 && (
              <div>
                <h2 className="text-xl font-extrabold text-slate-950">
                  6. Aapki total team size kitni hai?
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {(["1–5", "6–15", "16–50", "50+"] as BlueprintTeamSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, teamSize: sz }))}
                      className={`rounded-2xl border p-4 text-center text-sm font-extrabold transition ${
                        answers.teamSize === sz
                          ? "brand-bg border-transparent text-white shadow-md"
                          : "border-slate-200 bg-slate-50 text-slate-900 hover:border-indigo-300"
                      }`}
                    >
                      {sz} Staff
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 7 && (
              <div>
                <h2 className="text-xl font-extrabold text-slate-950">
                  7. Sabse badi problem kya hai? (Select up to 3)
                </h2>
                <div className="mt-4 space-y-2">
                  {HEADACHE_OPTIONS.map((hd) => {
                    const active = answers.headaches.includes(hd);
                    return (
                      <button
                        key={hd}
                        type="button"
                        onClick={() => toggleMulti("headaches", hd, 3)}
                        className={`w-full rounded-xl border px-4 py-3 text-left text-xs font-bold transition ${
                          active
                            ? "brand-bg border-transparent text-white shadow-sm"
                            : "border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {hd}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 8: Preview Teaser + 4-Field Unlock Gate */}
            {step === 8 && (
              <form onSubmit={handleUnlock} className="space-y-4">
                <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-indigo-50 p-5 text-center">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Your Custom Blueprint Is Ready!
                  </span>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white p-2.5 shadow-sm">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Est. Loss Found</p>
                      <p className="text-sm font-extrabold text-rose-600">
                        {formatINR(result.roi.monthlyLeakageInr)}/mo
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-2.5 shadow-sm">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Best Fit Stack</p>
                      <p className="text-sm font-extrabold text-indigo-600">
                        {result.recommendations.length} Apps
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-2.5 shadow-sm">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Sales Split</p>
                      <p className="text-sm font-extrabold text-emerald-700">
                        {result.verdict.aiPercent}% AI
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="flex items-center gap-1.5 text-lg font-extrabold text-slate-950">
                    <Lock className="h-4 w-4 text-indigo-600" />
                    Unlock Full Blueprint Instantly (No Password · No Card)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Fill 4 quick details to reveal your full AI vs Telecaller flowchart, ROI math &amp; 30-day rollout plan.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">Your Name *</label>
                    <input
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="e.g. Rajesh Sharma"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">Business Name *</label>
                    <input
                      required
                      value={leadBusiness}
                      onChange={(e) => setLeadBusiness(e.target.value)}
                      placeholder="e.g. Sharma Enterprises"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">
                      WhatsApp Number (+91) *
                    </label>
                    <input
                      required
                      type="tel"
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="9876543210"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">Email *</label>
                    <input
                      required
                      type="email"
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {gateError && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {gateError}
                  </p>
                )}

                <button
                  type="submit"
                  className="brand-bg w-full rounded-xl py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25"
                >
                  Unlock My Free Business Blueprint →
                </button>
              </form>
            )}

            {/* Navigation Footer */}
            {step <= 7 && (
              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={step === 1}
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => (step === 7 ? nextFromStep7() : setStep((s) => s + 1))}
                  className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold text-white shadow-md"
                >
                  {step === 7 ? "See My Blueprint Result" : "Next"} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* FULL UNLOCKED VISUAL BLUEPRINT */}
        {unlocked && (
          <div className="mt-8 space-y-6">
            {/* 1. Honest AI vs Telecaller Sales Verdict */}
            <section className="rounded-3xl border border-indigo-200 bg-white p-6 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" /> Honest Sales Model Verdict
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
                  {result.businessLabel} · {answers.teamSize} Staff
                </span>
              </div>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-950">
                {result.verdict.headline}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {result.verdict.explanation}
              </p>

              {/* Visual Split Bar */}
              <div className="mt-4">
                <div className="flex justify-between text-xs font-extrabold">
                  <span className="text-indigo-700">🤖 AI Automation: {result.verdict.aiPercent}%</span>
                  <span className="text-emerald-700">
                    📞 {result.verdict.mode === "hybrid_telecaller" ? "Telecaller Closing" : "Owner Oversight"}:{" "}
                    {result.verdict.humanPercent}%
                  </span>
                </div>
                <div className="mt-1.5 flex h-4 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="brand-bg h-full"
                    style={{ width: `${result.verdict.aiPercent}%` }}
                  />
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${result.verdict.humanPercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-900">
                    <Bot className="h-4 w-4 text-indigo-600" /> AI Bots Will Handle
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {result.verdict.aiRole}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                    <Users className="h-4 w-4 text-emerald-600" /> Your Team Will Handle
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {result.verdict.humanRole}
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Aaj vs Kal Visual Flowchart */}
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-3xl border border-rose-200 bg-rose-50/50 p-5">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-700">
                  <TrendingDown className="h-4 w-4" /> Aaj (Without Automation)
                </p>
                <ol className="mt-3 space-y-2.5">
                  {result.beforeSteps.map((s, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-rose-100 bg-white p-3 text-xs font-semibold text-slate-800"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[10px] font-black text-rose-700">
                        {idx + 1}
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-5">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" /> Kal (Your Custom System)
                </p>
                <ol className="mt-3 space-y-2.5">
                  {result.afterSteps.map((s, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-white p-3 text-xs font-semibold text-slate-800"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-black text-white">
                        ✓
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            {/* 3. ROI & Leakage Math */}
            <section className="rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-[10px] font-bold uppercase text-rose-300">
                    Est. Monthly Leakage Right Now
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-white">
                    {formatINR(result.roi.monthlyLeakageInr)}/mo
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-[10px] font-bold uppercase text-emerald-300">
                    Recommended Stack (Monthly Eq.)
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-white">
                    {formatINR(result.roi.stackMonthlyEqInr)}/mo
                  </p>
                  <p className="text-[10px] text-slate-300">
                    Billed annually ({formatINR(result.roi.stackAnnualInr)}/yr + 18% GST)
                  </p>
                </div>
                <div className="rounded-2xl bg-indigo-500/30 p-4">
                  <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-indigo-200">
                    <IndianRupee className="h-3 w-3" /> Break-Even Payback
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-white">
                    Just {result.roi.dealsToRecoverYear} extra deal{result.roi.dealsToRecoverYear > 1 ? "s" : ""}
                  </p>
                  <p className="text-[10px] text-indigo-100">recovers the full year cost!</p>
                </div>
              </div>
            </section>

            {/* 4. Custom Recommended Stack + 30-Day Rollout */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-extrabold text-slate-950">
                Your Recommended Software Stack &amp; 30-Day Rollout
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Live synced with our latest product catalog &amp; feature improvements — zero irrelevant apps.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {result.recommendations.map((rec) => (
                  <div
                    key={rec.product.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="brand-bg flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white">
                          <ProductIcon icon={rec.product.icon} className="h-5 w-5" />
                        </span>
                        <div>
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                            {rec.rolloutPhase}
                          </span>
                          <h3 className="text-base font-extrabold text-slate-950">
                            {rec.product.name}
                          </h3>
                        </div>
                      </div>
                      <span className="text-right text-xs font-extrabold text-slate-900">
                        ~{formatINR(rec.monthlyEqPrice)}
                        <span className="block text-[9px] font-medium text-slate-500">/mo eq.</span>
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-slate-700">
                      <strong>Why it fits you:</strong> {rec.whyForYou}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      ✓ {rec.problemSolved}
                    </p>
                    {rec.latestUpdates.length > 0 && (
                      <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-900">
                        ✨ Latest: {rec.latestUpdates[0].title}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 5. CTA & Print/Save PDF */}
            <section className="no-print flex flex-col items-center justify-between gap-4 rounded-3xl border border-indigo-200 bg-indigo-50 p-6 sm:flex-row">
              <div>
                <h3 className="text-lg font-extrabold text-slate-950">
                  Ready to Launch Your Custom Blueprint?
                </h3>
                <p className="text-xs text-slate-600">
                  All your details &amp; recommended softwares are pre-filled on Signup — just set a password!
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4" /> Print / Save PDF
                </button>
                <Link
                  href={signupHref}
                  className="brand-bg inline-flex items-center gap-2 rounded-xl px-6 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-500/25"
                >
                  Start 7-Day Free Trial (No Credit Card Needed) <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
