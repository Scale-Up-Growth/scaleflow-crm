"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Globe,
  HelpCircle,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { useBotStore } from "@/lib/bot-store";

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function BusinessBrainStudio({ onToast }: { onToast: (msg: string) => void }) {
  const {
    botState,
    applyScannedBrain,
    resolveUnansweredQuestion,
    dismissUnansweredQuestion,
  } = useBotStore();
  const { config } = botState;

  const [mode, setMode] = useState<"wizard" | "url" | "text">("wizard");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [scanUrl, setScanUrl] = useState(config.websiteUrl || "");
  const [rawText, setRawText] = useState("");
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  // 5-Question Guided Setup Wizard state
  const [wBiz, setWBiz] = useState(config.businessName || "");
  const [wCity, setWCity] = useState(config.city || "");
  const [wWa, setWWa] = useState(config.whatsappNumber || "");
  const [wProducts, setWProducts] = useState("");
  const [wUsp, setWUsp] = useState(config.usp || "");
  const [wOffer, setWOffer] = useState(config.offerBanner || "");
  const [wDoubts, setWDoubts] = useState("");
  const [wAddrTime, setWAddrTime] = useState(
    [config.address, config.timings].filter(Boolean).join(" | ")
  );

  // Unanswered question answer drafts
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});

  // Compute live Business Brain Readiness Score (0–100%)
  const checks = [
    {
      label: "Business Name & City",
      pts: 20,
      ok: Boolean(config.businessName.trim() && config.city.trim()),
    },
    {
      label: "Products with ₹ Prices & Benefits",
      pts: 25,
      ok:
        config.products.length > 0 &&
        config.products.every((p) => p.name.trim() && p.benefit.trim()),
    },
    {
      label: "Speciality (USP) & Offer Banner",
      pts: 20,
      ok: Boolean((config.usp || "").trim() && config.offerBanner.trim()),
    },
    {
      label: "Objection Rebuttals",
      pts: 20,
      ok: config.objections.length >= 2,
    },
    {
      label: "Address & Timings",
      pts: 15,
      ok: Boolean((config.address || "").trim() && (config.timings || "").trim()),
    },
  ];
  const score = checks.reduce((s, c) => s + (c.ok ? c.pts : 0), 0);
  const missing = checks.filter((c) => !c.ok);

  const toggleVoiceCapture = () => {
    if (typeof window === "undefined") return;
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      setError("Voice mic works best in Chrome/Edge. You can paste your rate card below.");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript || "";
      setListening(false);
      if (t) setRawText((prev) => (prev ? `${prev}\n${t}` : t));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    setError("");
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const runBrainScan = async () => {
    setError("");
    setBusy(true);
    try {
      const payload =
        mode === "url"
          ? { mode: "url", url: scanUrl }
          : mode === "text"
          ? { mode: "text", rawText }
          : {
              mode: "wizard",
              wizard: {
                businessName: wBiz,
                city: wCity,
                whatsappNumber: wWa,
                productsAndRates: wProducts,
                usp: wUsp,
                currentOffer: wOffer,
                commonDoubts: wDoubts,
                addressTimings: wAddrTime,
              },
            };

      const res = await fetch("/api/ai/scan-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        engine?: string;
        brain?: Parameters<typeof applyScannedBrain>[0];
      };
      if (!res.ok || !data.ok || !data.brain) {
        setError(data.error || "Could not extract details. Try adding more info.");
        return;
      }
      applyScannedBrain(data.brain);
      onToast(
        `Master Business Brain ready for all 4 AI bots! (${
          data.engine === "gemini" ? "Gemini AI" : "Smart Scanner"
        })`
      );
    } catch {
      setError("Network error while building Business Brain.");
    } finally {
      setBusy(false);
    }
  };

  const unanswered = config.unansweredQuestions || [];

  return (
    <div className="mb-6 space-y-4">
      {/* Brain Readiness Score */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="brand-soft-bg brand-text flex h-9 w-9 items-center justify-center rounded-xl">
              <Brain className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-slate-950">
                Master Business Brain Readiness:{" "}
                <span className={score >= 80 ? "text-emerald-600" : "text-amber-600"}>
                  {score}%
                </span>
              </p>
              <p className="text-[11px] text-slate-500">
                Train ONCE — automatically syncs to Website, WhatsApp, Instagram &amp; Voice/QR Bots!
              </p>
            </div>
          </div>
          {score >= 80 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Ready to Close Sales
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" /> Add missing info below
            </span>
          )}
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${
              score >= 80 ? "bg-emerald-500" : "bg-amber-500"
            }`}
            style={{ width: `${score}%` }}
          />
        </div>
        {missing.length > 0 && (
          <p className="mt-2 text-[11px] font-semibold text-amber-800">
            Missing: {missing.map((m) => m.label).join(" · ")}
          </p>
        )}
      </div>

      {/* 1-Click Master Brain Setup Studio */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-emerald-50/40 p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-950">
              <Wand2 className="h-4 w-4 text-indigo-600" /> Auto-Train Your Bot for ANY Business
            </h2>
            <p className="text-[11px] text-slate-600">
              Jewellery, Salon, Gym, Solar, Clinic, CA, Coaching, Showroom, Factory — works for EVERY industry.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "wizard", label: "5-Question Wizard", icon: Sparkles },
                { id: "url", label: "Scan Website URL", icon: Globe },
                { id: "text", label: "Voice / Paste List", icon: Mic },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    setError("");
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                    mode === m.id
                      ? "brand-bg border-transparent text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-3 w-3" /> {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode 1: 5-Question Guided Setup Wizard (Default!) */}
        {mode === "wizard" && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700">1. Business Name</label>
                <input
                  value={wBiz}
                  onChange={(e) => setWBiz(e.target.value)}
                  placeholder="e.g. Glow Salon"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700">City</label>
                <input
                  value={wCity}
                  onChange={(e) => setWCity(e.target.value)}
                  placeholder="e.g. Jaipur"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-[11px] font-bold text-slate-700">WhatsApp (91...)</label>
                <input
                  value={wWa}
                  onChange={(e) => setWWa(e.target.value)}
                  placeholder="919876543210"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700">
                2. Kya bechte ho &amp; ₹ Rates? (1 per line)
              </label>
              <textarea
                rows={3}
                value={wProducts}
                onChange={(e) => setWProducts(e.target.value)}
                placeholder={"Haircut ₹299\nBridal Makeup ₹15000\nKeratin Spa ₹2499"}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-700">
                  3. Aapki Khaas Baat (USP) &amp; Offer
                </label>
                <input
                  value={wUsp}
                  onChange={(e) => setWUsp(e.target.value)}
                  placeholder="e.g. 10+ yrs certified artists, genuine brands"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  value={wOffer}
                  onChange={(e) => setWOffer(e.target.value)}
                  placeholder="Current Offer: e.g. Flat 15% OFF first visit"
                  className="mt-1.5 w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700">
                4. Customer ke Common Doubts (optional)
              </label>
              <textarea
                rows={2}
                value={wDoubts}
                onChange={(e) => setWDoubts(e.target.value)}
                placeholder={"Home service: Yes, Jaipur mein ₹200 extra\nParking: Free parking available"}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700">
                5. Address &amp; Timings
              </label>
              <textarea
                rows={2}
                value={wAddrTime}
                onChange={(e) => setWAddrTime(e.target.value)}
                placeholder="Vaishali Nagar, Jaipur | Open Daily 10 AM - 9 PM"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
        )}

        {/* Mode 2: Auto-Scan Website URL */}
        {mode === "url" && (
          <div className="mt-4">
            <label className="text-[11px] font-bold text-slate-700">
              Paste your public website URL — AI will scan &amp; fill your Business Brain:
            </label>
            <input
              value={scanUrl}
              onChange={(e) => setScanUrl(e.target.value)}
              placeholder="https://yourbusiness.com"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium"
            />
          </div>
        )}

        {/* Mode 3: 60-Sec Hinglish Voice / Paste Rate Card */}
        {mode === "text" && (
          <div className="mt-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-bold text-slate-700">
                Bol kar samjhao OR WhatsApp catalog / price list paste karo:
              </label>
              <button
                type="button"
                onClick={toggleVoiceCapture}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-white ${
                  listening ? "animate-pulse bg-rose-600" : "brand-bg"
                }`}
              >
                {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {listening ? "Stop Mic" : "Speak in Hinglish"}
              </button>
            </div>
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Mera Jaipur mein Glow Salon hai, haircut ₹299, bridal makeup ₹15000, subah 10 se raat 9 baje tak khula hai, pehli visit par 15% off hai..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500">
            Note: Auto-fill ke baad bhi niche saare fields kabhi bhi edit kar sakte ho!
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={runBrainScan}
            className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/20 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {busy ? "Building Business Brain..." : "Generate Master Business Brain →"}
          </button>
        </div>
      </div>

      {/* Self-Learning "Unanswered Questions" Inbox */}
      {unanswered.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-amber-950">
            <HelpCircle className="h-4 w-4 text-amber-600" />
            Self-Learning Inbox — Unanswered Questions ({unanswered.length})
          </h3>
          <p className="mt-0.5 text-[11px] text-amber-800">
            Zero-Guessing shield ne in sawalon ka galat jawab dene ki jagah owner ko forward kiya —
            1 baar jawab save karo aur agli baar AI khud reply dega!
          </p>
          <div className="mt-3 space-y-2.5">
            {unanswered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-white p-3 sm:flex-row sm:items-center"
              >
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-900">&ldquo;{item.question}&rdquo;</p>
                  <input
                    value={answerDrafts[item.id] || ""}
                    onChange={(e) =>
                      setAnswerDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Type exact answer to teach your bot..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const ans = (answerDrafts[item.id] || "").trim();
                      if (!ans) return;
                      resolveUnansweredQuestion(item.id, item.question, ans);
                      onToast("✓ Bot learned new answer permanently!");
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    Save &amp; Teach
                  </button>
                  <button
                    type="button"
                    onClick={() => dismissUnansweredQuestion(item.id)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
