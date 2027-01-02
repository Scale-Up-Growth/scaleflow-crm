"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  ExternalLink,
  Flame,
  IndianRupee,
  MessageCircle,
  Plus,
  QrCode,
  RotateCcw,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { BOT_INDUSTRY_PRESETS, useBotStore } from "@/lib/bot-store";
import type { BotIndustryKey, BotSalesStyle } from "@/lib/bot-types";
import { formatINR, formatShortDate } from "@/lib/helpers";

type BotTab = "builder" | "simulator" | "leads" | "share";
type SalesStage = "discovery" | "pitch" | "objection" | "closing";

interface SimMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  engine?: string;
}

const STAGE_ORDER: Array<{ id: SalesStage; label: string }> = [
  { id: "discovery", label: "Discovery" },
  { id: "pitch", label: "Value & Loss Pitch" },
  { id: "objection", label: "Objection Handled" },
  { id: "closing", label: "Ready to Close" },
];

export function BotWorkspace() {
  const { addLead } = useAppStore();
  const {
    botState,
    updateConfig,
    applyIndustryPreset,
    addProduct,
    deleteProduct,
    addObjection,
    deleteObjection,
    captureBotLead,
    markLeadPushedToCrm,
    incrementStats,
    resetBotDemo,
  } = useBotStore();
  const { config, leads } = botState;

  const [tab, setTab] = useState<BotTab>("builder");
  const [toast, setToast] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [publicUrl, setPublicUrl] = useState("https://scaleflow-crm-kappa.vercel.app/bot/live");

  // New Product form
  const [newProdName, setNewProdName] = useState("");
  const [newProdPrice, setNewProdPrice] = useState("");
  const [newProdBilling, setNewProdBilling] = useState("per month");
  const [newProdBenefit, setNewProdBenefit] = useState("");
  const [newProdLoss, setNewProdLoss] = useState("");

  // New Objection form
  const [newObjTrigger, setNewObjTrigger] = useState("");
  const [newObjResp, setNewObjResp] = useState("");

  // Simulator state
  const [simMsgs, setSimMsgs] = useState<SimMessage[]>([]);
  const [simInput, setSimInput] = useState("");
  const [simBusy, setSimBusy] = useState(false);
  const [simStage, setSimStage] = useState<SalesStage>("discovery");
  const [simShowCapture, setSimShowCapture] = useState(false);
  const [simEngine, setSimEngine] = useState<"gemini" | "smart-local">("smart-local");
  const [simLeadName, setSimLeadName] = useState("");
  const [simLeadPhone, setSimLeadPhone] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPublicUrl(`${window.location.origin}/bot/${config.slug || "live"}`);
    }
  }, [config.slug]);

  useEffect(() => {
    QRCode.toDataURL(publicUrl, { width: 280, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => undefined);
  }, [publicUrl]);

  useEffect(() => {
    if (simMsgs.length === 0) {
      setSimMsgs([{ id: "init", role: "bot", text: config.welcomeMessage }]);
    }
  }, [config.welcomeMessage, simMsgs.length]);

  const sendSimMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || simBusy) return;
    const id = `${Date.now()}`;
    const nextHistory = [...simMsgs, { id: `u-${id}`, role: "user" as const, text }];
    setSimMsgs(nextHistory);
    setSimInput("");
    setSimBusy(true);
    incrementStats({ conversations: 1 });

    try {
      const res = await fetch("/api/ai/sales-bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          config,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        stage?: SalesStage;
        suggestLeadCapture?: boolean;
        engine?: "gemini" | "smart-local";
      };
      if (data.stage) {
        setSimStage(data.stage);
        if (data.stage === "objection") incrementStats({ objections: 1 });
      }
      if (data.suggestLeadCapture) setSimShowCapture(true);
      if (data.engine) setSimEngine(data.engine);
      setSimMsgs((prev) => [
        ...prev,
        {
          id: `b-${id}`,
          role: "bot",
          text: data.reply || "Tell me more about what you need!",
          engine: data.engine,
        },
      ]);
    } catch {
      setSimMsgs((prev) => [
        ...prev,
        {
          id: `b-${id}`,
          role: "bot",
          text: "Could not reach AI endpoint — please try again.",
        },
      ]);
    } finally {
      setSimBusy(false);
    }
  };

  const embedSnippet = `<iframe src="${publicUrl}" style="width:100%;max-width:420px;height:620px;border:0;border-radius:20px;box-shadow:0 20px 50px rgba(15,23,42,0.18);" title="${config.businessName} AI Sales Bot"></iframe>`;

  const estSalarySaved = 30000;
  const activeStageIdx = STAGE_ORDER.findIndex((s) => s.id === simStage);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="brand-bg flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md">
              <Bot className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-lg font-extrabold text-slate-950 sm:text-xl">
                AI Sales Closer Bot
              </h1>
              <p className="text-xs text-slate-500">
                24×7 AI salesperson trained on your offers, losses & objections — zero extra hiring
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <IndianRupee className="h-3 w-3" /> Saving ~{formatINR(estSalarySaved)}/mo
            </span>
            <Link
              href={`/bot/${config.slug || "live"}`}
              target="_blank"
              className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
            >
              Open Live Bot <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => {
                resetBotDemo();
                setSimMsgs([]);
                showToast("Reset to default demo config.");
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          {(
            [
              { id: "builder", label: "Bot Builder & Training", icon: Settings },
              { id: "simulator", label: "Live AI Simulator", icon: Sparkles },
              { id: "leads", label: `Captured Leads & ROI (${leads.length})`, icon: Users },
              { id: "share", label: "Embed & Share Link", icon: QrCode },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? "bg-slate-950 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {toast && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
            ✓ {toast}
          </div>
        )}

        {/* TAB 1: BOT BUILDER & TRAINING */}
        {tab === "builder" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              {/* Industry Presets */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  1-Click Indian Industry Presets
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Auto-loads realistic products, ₹ prices, loss framing & objections.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(Object.keys(BOT_INDUSTRY_PRESETS) as BotIndustryKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        applyIndustryPreset(key);
                        setSimMsgs([]);
                        showToast(`Loaded ${BOT_INDUSTRY_PRESETS[key].label} preset!`);
                      }}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                        config.industry === key
                          ? "brand-bg border-transparent text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {BOT_INDUSTRY_PRESETS[key].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bot Identity */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">Bot Identity & Selling Style</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">Business Name</label>
                    <input
                      value={config.businessName}
                      onChange={(e) => updateConfig({ businessName: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">Bot Name</label>
                    <input
                      value={config.botName}
                      onChange={(e) => updateConfig({ botName: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">City</label>
                    <input
                      value={config.city}
                      onChange={(e) => updateConfig({ city: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">WhatsApp (91...)</label>
                    <input
                      value={config.whatsappNumber}
                      onChange={(e) => updateConfig({ whatsappNumber: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">Language</label>
                    <select
                      value={config.language}
                      onChange={(e) =>
                        updateConfig({ language: e.target.value as "hinglish" | "en" })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    >
                      <option value="hinglish">Hinglish (Best in India)</option>
                      <option value="en">Professional English</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">Sales Style</label>
                    <select
                      value={config.salesStyle}
                      onChange={(e) =>
                        updateConfig({ salesStyle: e.target.value as BotSalesStyle })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    >
                      <option value="roi_closer">ROI & Loss Closer</option>
                      <option value="advisor">Friendly Advisor</option>
                      <option value="urgency">Offer & Urgency</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">
                    Current Offer Banner (Bot Pitches This!)
                  </label>
                  <input
                    value={config.offerBanner}
                    onChange={(e) => updateConfig({ offerBanner: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Welcome Message</label>
                  <textarea
                    rows={2}
                    value={config.welcomeMessage}
                    onChange={(e) => updateConfig({ welcomeMessage: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Right: Products & Objections */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Products / Offers Trained ({config.products.length})
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Bot pitches BOTH the <strong>Benefit</strong> AND the{" "}
                  <strong>Loss Without Buying</strong> to close faster!
                </p>

                <div className="mt-3 space-y-3">
                  {config.products.map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-slate-900">
                            {p.name}{" "}
                            <span className="brand-text ml-1 text-xs">
                              {formatINR(p.price)} ({p.billingLabel})
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-emerald-800">
                            <strong>✓ Fayda:</strong> {p.benefit}
                          </p>
                          <p className="mt-0.5 text-xs text-rose-700">
                            <strong>⚠ Loss if delayed:</strong> {p.lossWithout}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id)}
                          aria-label="Delete product"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Product Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newProdName.trim()) return;
                    addProduct({
                      name: newProdName.trim(),
                      price: Number(newProdPrice) || 0,
                      billingLabel: newProdBilling.trim() || "one-time",
                      benefit: newProdBenefit.trim() || "Saves time and boosts results.",
                      lossWithout:
                        newProdLoss.trim() || "Delaying costs missed customers every week.",
                    });
                    setNewProdName("");
                    setNewProdPrice("");
                    setNewProdBenefit("");
                    setNewProdLoss("");
                    showToast("Product added to AI Sales Bot!");
                  }}
                  className="mt-4 space-y-2.5 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 p-3.5"
                >
                  <p className="text-[11px] font-bold text-indigo-700">+ Add New Offer to Train Bot</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      placeholder="Offer / Product Name *"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      placeholder="Price ₹"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={newProdBilling}
                      onChange={(e) => setNewProdBilling(e.target.value)}
                      placeholder="e.g. per month / package"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    value={newProdBenefit}
                    onChange={(e) => setNewProdBenefit(e.target.value)}
                    placeholder="Key Benefit (e.g. 2× more leads in 30 days)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <input
                    value={newProdLoss}
                    onChange={(e) => setNewProdLoss(e.target.value)}
                    placeholder="Loss Without Buying (e.g. Missing 10 leads/week = ₹25,000 loss)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="brand-bg inline-flex items-center gap-1 rounded-lg px-4 py-1.5 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Product
                  </button>
                </form>
              </div>

              {/* Objection Playbook */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Objection Rebuttal Playbook ({config.objections.length})
                </h2>
                <div className="mt-3 space-y-2">
                  {config.objections.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <div>
                        <p className="text-[11px] font-bold text-indigo-700">
                          When buyer says: &ldquo;{o.trigger}&rdquo;
                        </p>
                        <p className="mt-0.5 text-xs text-slate-700">{o.response}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteObjection(o.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newObjTrigger.trim() || !newObjResp.trim()) return;
                    addObjection({
                      trigger: newObjTrigger.trim(),
                      response: newObjResp.trim(),
                    });
                    setNewObjTrigger("");
                    setNewObjResp("");
                    showToast("Objection rebuttal added!");
                  }}
                  className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                  <input
                    value={newObjTrigger}
                    onChange={(e) => setNewObjTrigger(e.target.value)}
                    placeholder="Keywords (e.g. mehenga budget)"
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <input
                    value={newObjResp}
                    onChange={(e) => setNewObjResp(e.target.value)}
                    placeholder="Bot's smart reply..."
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-bold text-white sm:col-span-3"
                  >
                    + Save Objection Reply
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE AI SIMULATOR */}
        {tab === "simulator" && (
          <div className="mx-auto max-w-3xl space-y-4">
            {/* Sales Stage Progress */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">
                  Live Sales Funnel Stage
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                  Engine: {simEngine === "gemini" ? "Gemini AI Live" : "Smart Closer"}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {STAGE_ORDER.map((s, idx) => (
                  <div
                    key={s.id}
                    className={`rounded-xl border px-3 py-2 text-center text-[11px] font-bold ${
                      idx <= activeStageIdx
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-slate-50 text-slate-400"
                    }`}
                  >
                    {idx + 1}. {s.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Chat Box */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between bg-slate-950 px-5 py-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl">
                    <Bot className="h-4 w-4 text-white" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">{config.botName}</p>
                    <p className="text-[10px] text-emerald-300">
                      Testing {config.businessName} · Strict Sales Guardrails ON
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSimMsgs([{ id: "init", role: "bot", text: config.welcomeMessage }]);
                    setSimStage("discovery");
                    setSimShowCapture(false);
                  }}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold hover:bg-white/20"
                >
                  Clear Chat
                </button>
              </div>

              <div className="max-h-[380px] space-y-3 overflow-y-auto bg-slate-50 p-4">
                {simMsgs.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm ${
                        m.role === "user"
                          ? "brand-bg font-medium text-white"
                          : "border border-slate-200 bg-white text-slate-800"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {simBusy && (
                  <p className="text-[11px] font-semibold text-indigo-600">
                    {config.botName} is typing...
                  </p>
                )}

                {simShowCapture && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!simLeadName.trim() || !simLeadPhone.trim()) return;
                      captureBotLead({
                        name: simLeadName.trim(),
                        phone: simLeadPhone.trim(),
                        requirement: "Simulator test lead",
                        intent: "Hot",
                        sourceSlug: config.slug || "live",
                      });
                      setSimLeadName("");
                      setSimLeadPhone("");
                      setSimShowCapture(false);
                      showToast("Test lead saved inside Captured Leads tab!");
                    }}
                    className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"
                  >
                    <p className="text-xs font-extrabold text-emerald-900">
                      Lock Best Offer / Book Priority Callback
                    </p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        required
                        value={simLeadName}
                        onChange={(e) => setSimLeadName(e.target.value)}
                        placeholder="Your Name"
                        className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        required
                        value={simLeadPhone}
                        onChange={(e) => setSimLeadPhone(e.target.value)}
                        placeholder="WhatsApp No."
                        className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                      >
                        Submit Lead →
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* 1-Tap Buyer Test Prompts */}
              <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-4 py-2">
                {[
                  "Price zyada hai",
                  "Nahi lene par kya loss hoga?",
                  "Booking / Demo karna hai",
                  "Soch ke batata hoon",
                  "Aaj cricket kaun jeetega?",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendSimMessage(prompt)}
                    className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[10px] font-bold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendSimMessage(simInput);
                }}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
              >
                <input
                  value={simInput}
                  onChange={(e) => setSimInput(e.target.value)}
                  placeholder="Type a buyer message to test closing..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
                <button
                  type="submit"
                  className="brand-bg inline-flex h-10 w-10 items-center justify-center rounded-xl text-white"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: CAPTURED LEADS & ROI */}
        {tab === "leads" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-[10px] font-bold uppercase text-emerald-700">
                  Sales Rep Salary Saved
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-900">
                  {formatINR(estSalarySaved)}/mo
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[10px] font-bold uppercase text-slate-500">Conversations</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-950">
                  {botState.totalConversations}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[10px] font-bold uppercase text-slate-500">
                  Objections Handled
                </p>
                <p className="mt-1 text-2xl font-extrabold text-indigo-600">
                  {botState.objectionsHandled}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[10px] font-bold uppercase text-slate-500">Captured Leads</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-950">{leads.length}</p>
              </div>
            </div>

            <div className="space-y-3">
              {leads.map((lead) => {
                const waText = encodeURIComponent(
                  `Namaste ${lead.name} ji, ${config.businessName} se baat kar raha hoon — aapki enquiry "${lead.requirement}" ke baare mein best offer share karoon?`
                );
                const digits = lead.phone.replace(/\D/g, "");
                const waPhone = digits.length === 10 ? `91${digits}` : digits;
                return (
                  <div
                    key={lead.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-950">{lead.name}</span>
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            lead.intent === "Hot"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          <Flame className="h-3 w-3" /> {lead.intent}
                        </span>
                        <span suppressHydrationWarning className="text-[10px] text-slate-400">
                          {formatShortDate(lead.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {lead.phone} · {lead.requirement}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`https://wa.me/${waPhone}?text=${waText}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Close
                      </a>
                      <button
                        type="button"
                        disabled={lead.pushedToCrm}
                        onClick={() => {
                          addLead({
                            name: lead.name,
                            company: "",
                            phone: lead.phone,
                            email: "",
                            city: config.city,
                            source: "Website Form",
                            stage: "Demo",
                            value: config.products[0]?.price || 19999,
                            nextFollowUp: new Date(Date.now() + 3600000)
                              .toISOString()
                              .slice(0, 16),
                            notes: `Captured by AI Sales Closer Bot: ${lead.requirement}`,
                          });
                          markLeadPushedToCrm(lead.id);
                          showToast(`${lead.name} pushed straight to Sales CRM!`);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 disabled:border-emerald-200 disabled:bg-emerald-50 disabled:text-emerald-700"
                      >
                        {lead.pushedToCrm ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Synced to CRM
                          </>
                        ) : (
                          <>
                            Push to Sales CRM <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: EMBED & SHARE LINK */}
        {tab === "share" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Public AI Salesperson Link (Instagram / WhatsApp / Ads)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Share this link anywhere — visitors chat directly with {config.botName} without
                  logging in!
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    readOnly
                    value={publicUrl}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(publicUrl);
                      showToast("Public Bot Link copied!");
                    }}
                    className="brand-bg inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Link
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  1-Line Website Embed Code
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Paste on WordPress, Shopify, Wix, or any custom HTML website.
                </p>
                <textarea
                  readOnly
                  rows={3}
                  value={embedSnippet}
                  className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] text-emerald-300"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(embedSnippet);
                    showToast("Embed iframe code copied!");
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Embed Code
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center lg:col-span-5">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold text-indigo-700">
                <ShieldCheck className="h-3 w-3" /> Showroom / Reception QR Standee
              </span>
              <h3 className="mt-3 text-lg font-extrabold text-slate-950">{config.businessName}</h3>
              <p className="text-xs text-slate-500">
                Scan to chat with {config.botName} & grab today&apos;s offer
              </p>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="AI Sales Bot QR Standee"
                  className="mx-auto mt-4 h-48 w-48 rounded-2xl border border-slate-200 p-2"
                />
              )}
              <div className="mt-4 flex justify-center gap-2">
                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`${config.slug || "sales-bot"}-qr.png`}
                    className="brand-bg rounded-xl px-4 py-2 text-xs font-bold text-white"
                  >
                    Download QR PNG
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Print Standee
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
