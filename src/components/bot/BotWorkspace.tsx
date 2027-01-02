"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowRight,
  Bot,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Flame,
  IndianRupee,
  Instagram,
  MessageCircle,
  Mic,
  MicOff,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { BOT_INDUSTRY_PRESETS, useBotStore } from "@/lib/bot-store";
import { BusinessBrainStudio } from "./BusinessBrainStudio";
import type { BotChannelMode, BotIndustryKey, BotSalesStyle } from "@/lib/bot-types";
import { formatINR, formatShortDate } from "@/lib/helpers";

type BotTab = "builder" | "simulator" | "leads" | "channel";
type SalesStage = "discovery" | "pitch" | "objection" | "closing";

interface SimMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  engine?: string;
}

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

const STAGE_ORDER: Array<{ id: SalesStage; label: string }> = [
  { id: "discovery", label: "Discovery" },
  { id: "pitch", label: "Value & Loss Pitch" },
  { id: "objection", label: "Objection Handled" },
  { id: "closing", label: "Ready to Close" },
];

const CHANNEL_META: Record<
  BotChannelMode,
  {
    title: string;
    subtitle: string;
    channelTabLabel: string;
    defaultTab: BotTab;
    openHrefSuffix: string;
  }
> = {
  website: {
    title: "AI Website Sales Bot",
    subtitle: "1-line floating chat bubble (<script>) & inline embed that closes visitors 24×7",
    channelTabLabel: "Floating Widget & Embed",
    defaultTab: "channel",
    openHrefSuffix: "",
  },
  whatsapp: {
    title: "WhatsApp AI Auto-Closer",
    subtitle: "Meta Cloud API webhook + Click-to-WhatsApp Ad link builder + 24×7 AI closer",
    channelTabLabel: "WA Webhook & Ad Links",
    defaultTab: "channel",
    openHrefSuffix: "?channel=whatsapp",
  },
  instagram: {
    title: "Instagram DM & Comment AI",
    subtitle: "Turn viral Reel 'PRICE' comments into instant public replies & AI Auto-DMs",
    channelTabLabel: "Reel Triggers & IG Webhook",
    defaultTab: "channel",
    openHrefSuffix: "?channel=instagram",
  },
  voice_qr: {
    title: "AI Voice & QR Counter Bot",
    subtitle: "Multi-location QR standees & Hinglish Voice AI for counters, cards & expo stalls",
    channelTabLabel: "QR Standee Studio",
    defaultTab: "channel",
    openHrefSuffix: "?mode=voice&loc=counter",
  },
};

export function BotWorkspace({ channelMode = "website" }: { channelMode?: BotChannelMode }) {
  const { addLead } = useAppStore();
  const {
    botState,
    updateConfig,
    applyIndustryPreset,
    addProduct,
    updateProduct,
    deleteProduct,
    addObjection,
    updateObjection,
    deleteObjection,
    logUnansweredQuestion,
    addInstagramTrigger,
    deleteInstagramTrigger,
    addQrLocation,
    deleteQrLocation,
    captureBotLead,
    markLeadPushedToCrm,
    incrementStats,
    resetBotDemo,
  } = useBotStore();
  const { config, leads } = botState;
  const meta = CHANNEL_META[channelMode];

  const [tab, setTab] = useState<BotTab>(meta.defaultTab);
  const [toast, setToast] = useState("");
  const [origin, setOrigin] = useState("https://scaleflow-crm-kappa.vercel.app");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [selectedLocId, setSelectedLocId] = useState<string>(
    config.qrLocations?.[0]?.id || "qrl-1"
  );

  // New Product form
  const [newProdName, setNewProdName] = useState("");
  const [newProdPrice, setNewProdPrice] = useState("");
  const [newProdBilling, setNewProdBilling] = useState("per month");
  const [newProdBenefit, setNewProdBenefit] = useState("");
  const [newProdLoss, setNewProdLoss] = useState("");

  // New Objection form
  const [newObjTrigger, setNewObjTrigger] = useState("");
  const [newObjResp, setNewObjResp] = useState("");

  // Inline Edit anytime states (Products & Objections)
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [editingObjId, setEditingObjId] = useState<string | null>(null);

  // New Instagram Trigger form
  const [igKeyword, setIgKeyword] = useState("");
  const [igCommentReply, setIgCommentReply] = useState("");
  const [igDmOpening, setIgDmOpening] = useState("");
  const [igTestComment, setIgTestComment] = useState("PRICE please");
  const [igTestResult, setIgTestResult] = useState<{
    matchedKeyword: string | null;
    publicCommentReply: string | null;
    dmCloserReply: string;
    engine: string;
  } | null>(null);
  const [igTestBusy, setIgTestBusy] = useState(false);

  // WhatsApp Webhook test state
  const [waTestMsg, setWaTestMsg] = useState("Hi, price aur offer batao?");
  const [waTestResult, setWaTestResult] = useState<{
    mode: string;
    reply: string;
    engine: string;
  } | null>(null);
  const [waTestBusy, setWaTestBusy] = useState(false);

  // New QR Location form
  const [newQrLabel, setNewQrLabel] = useState("");
  const [newQrPlacement, setNewQrPlacement] = useState("Desk Standee");

  // Simulator state
  const [simMsgs, setSimMsgs] = useState<SimMessage[]>([]);
  const [simInput, setSimInput] = useState("");
  const [simBusy, setSimBusy] = useState(false);
  const [simStage, setSimStage] = useState<SalesStage>("discovery");
  const [simShowCapture, setSimShowCapture] = useState(false);
  const [simEngine, setSimEngine] = useState<"gemini" | "smart-local">("smart-local");
  const [simLeadName, setSimLeadName] = useState("");
  const [simLeadPhone, setSimLeadPhone] = useState("");
  const [listening, setListening] = useState(false);
  const [speakOut, setSpeakOut] = useState(channelMode === "voice_qr");
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const qrLocations = config.qrLocations || [];
  const activeQrLoc = qrLocations.find((l) => l.id === selectedLocId) || qrLocations[0];
  const locSlug = activeQrLoc
    ? activeQrLoc.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    : "counter";
  const publicUrl = `${origin}/bot/${config.slug || "live"}`;
  const qrTargetUrl =
    channelMode === "voice_qr"
      ? `${publicUrl}?mode=voice&loc=${encodeURIComponent(locSlug)}`
      : `${publicUrl}${meta.openHrefSuffix}`;

  useEffect(() => {
    QRCode.toDataURL(qrTargetUrl, { width: 300, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => undefined);
  }, [qrTargetUrl]);

  useEffect(() => {
    if (simMsgs.length === 0) {
      setSimMsgs([{ id: "init", role: "bot", text: config.welcomeMessage }]);
    }
  }, [config.welcomeMessage, simMsgs.length]);

  const speakText = (text: string) => {
    if (!speakOut || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ""));
      utter.lang = "en-IN";
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
    }
  };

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
        unanswered?: boolean;
        engine?: "gemini" | "smart-local";
      };
      if (data.stage) {
        setSimStage(data.stage);
        if (data.stage === "objection") incrementStats({ objections: 1 });
      }
      if (data.unanswered) {
        logUnansweredQuestion(text);
      }
      if (data.suggestLeadCapture) setSimShowCapture(true);
      if (data.engine) setSimEngine(data.engine);
      const replyText = data.reply || "Tell me more about what you need!";
      setSimMsgs((prev) => [
        ...prev,
        { id: `b-${id}`, role: "bot", text: replyText, engine: data.engine },
      ]);
      speakText(replyText);
    } catch {
      setSimMsgs((prev) => [
        ...prev,
        { id: `b-${id}`, role: "bot", text: "Could not reach AI endpoint — please try again." },
      ]);
    } finally {
      setSimBusy(false);
    }
  };

  const toggleMic = () => {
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
      setSimInput("Price zyada hai, kya fayda hoga?");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript || "";
      setListening(false);
      if (t) void sendSimMessage(t);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const widgetScriptTag = `<script src="${origin}/api/bot-widget.js?slug=${config.slug || "live"}&color=%234f46e5&label=${encodeURIComponent(config.widgetLabel || "Chat with AI")}" defer></script>`;
  const embedSnippet = `<iframe src="${publicUrl}?embed=1" style="width:100%;max-width:420px;height:620px;border:0;border-radius:20px;box-shadow:0 20px 50px rgba(15,23,42,0.18);" allow="microphone" title="${config.businessName} AI Sales Bot"></iframe>`;
  const waWebhookUrl = `${origin}/api/webhooks/whatsapp-bot`;
  const igWebhookUrl = `${origin}/api/webhooks/instagram-bot`;
  const waAdLink = `https://wa.me/${(config.whatsappNumber || "919876543210").replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hi ${config.businessName}, saw your ad — please share price & today's offer!`
  )}`;

  const estSalarySaved = 30000;
  const activeStageIdx = STAGE_ORDER.findIndex((s) => s.id === simStage);

  const HeaderIcon =
    channelMode === "instagram"
      ? Instagram
      : channelMode === "whatsapp"
      ? MessageCircle
      : channelMode === "voice_qr"
      ? Mic
      : Bot;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="brand-bg flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md">
              <HeaderIcon className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-lg font-extrabold text-slate-950 sm:text-xl">{meta.title}</h1>
              <p className="text-xs text-slate-500">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <IndianRupee className="h-3 w-3" /> Saving ~{formatINR(estSalarySaved)}/mo
            </span>
            <Link
              href={`/bot/${config.slug || "live"}${meta.openHrefSuffix}`}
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
              { id: "channel", label: meta.channelTabLabel, icon: channelMode === "website" ? Code2 : QrCode },
              { id: "builder", label: "Bot Builder & Training", icon: Settings },
              { id: "simulator", label: "Live AI Simulator", icon: Sparkles },
              { id: "leads", label: `Captured Leads & ROI (${leads.length})`, icon: Users },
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

        {/* TAB: CHANNEL-SPECIFIC SETUP */}
        {tab === "channel" && channelMode === "website" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">
                  NEW · Intercom-Style Bubble
                </span>
                <h2 className="mt-2 text-base font-extrabold text-slate-950">
                  1-Line Floating Chat Bubble (&lt;script&gt;)
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Paste inside WordPress, Shopify, Wix, Webflow, or any HTML website before{" "}
                  <code>&lt;/body&gt;</code> — bottom-right floating AI salesperson launches instantly!
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <label className="text-[11px] font-bold text-slate-600">Button Label:</label>
                  <input
                    value={config.widgetLabel || "Chat with AI"}
                    onChange={(e) => updateConfig({ widgetLabel: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
                <textarea
                  readOnly
                  rows={3}
                  value={widgetScriptTag}
                  className="mt-3 w-full rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-emerald-300"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(widgetScriptTag);
                    showToast("1-line floating widget script copied!");
                  }}
                  className="brand-bg mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Floating Bubble Script
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">Inline Website Embed (iframe)</h2>
                <textarea
                  readOnly
                  rows={3}
                  value={embedSnippet}
                  className="mt-2 w-full rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-sky-300"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(embedSnippet);
                    showToast("Inline iframe embed copied!");
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Embed Code
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center lg:col-span-5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
                <ShieldCheck className="h-3 w-3" /> Direct Public Sales Page
              </span>
              <h3 className="mt-3 text-lg font-extrabold text-slate-950">{config.businessName}</h3>
              <p className="mt-1 text-xs text-slate-500">Share directly in Ads or email signatures</p>
              <input
                readOnly
                value={publicUrl}
                className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center text-xs font-semibold"
              />
              <div className="mt-3 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(publicUrl);
                    showToast("Public Bot URL copied!");
                  }}
                  className="brand-bg rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  Copy Link
                </button>
                <Link
                  href="/bot/live"
                  target="_blank"
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Open Live →
                </Link>
              </div>
            </div>
          </div>
        )}

        {tab === "channel" && channelMode === "whatsapp" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-2xl border border-emerald-200 bg-white p-5">
                <h2 className="text-base font-extrabold text-slate-950">
                  Meta WhatsApp Cloud API Webhook
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Connect once inside Meta Developers → WhatsApp → Configuration. AI replies inside
                  WhatsApp automatically 24×7!
                </p>
                <div className="mt-3 space-y-3 text-xs">
                  <div>
                    <label className="font-bold text-slate-600">Webhook Callback URL</label>
                    <div className="mt-1 flex gap-2">
                      <input
                        readOnly
                        value={waWebhookUrl}
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(waWebhookUrl);
                          showToast("WhatsApp Webhook URL copied!");
                        }}
                        className="rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="font-bold text-slate-600">Verify Token</label>
                      <input
                        value={config.whatsappVerifyToken || "scaleflow_wa_bot_2026"}
                        onChange={(e) => updateConfig({ whatsappVerifyToken: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-600">Phone Number ID (Live)</label>
                      <input
                        value={config.whatsappPhoneNumberId || ""}
                        onChange={(e) => updateConfig({ whatsappPhoneNumberId: e.target.value })}
                        placeholder="Optional (sandbox works without)"
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-bold text-slate-600">Permanent Access Token (Live)</label>
                    <input
                      type="password"
                      value={config.whatsappAccessToken || ""}
                      onChange={(e) => updateConfig({ whatsappAccessToken: e.target.value })}
                      placeholder="Optional — paste Meta token when ready for live auto-send"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Click-to-WhatsApp Ad Link Builder
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Paste into Facebook/Instagram Click-to-WhatsApp Ads & broadcasts.
                </p>
                <input
                  readOnly
                  value={waAdLink}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(waAdLink);
                    showToast("Click-to-WhatsApp Ad Link copied!");
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Ad Link
                </button>
              </div>
            </div>

            {/* Sandbox Webhook Test Card */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 lg:col-span-5">
              <h2 className="text-sm font-extrabold text-emerald-950">
                Live WhatsApp Webhook Simulator
              </h2>
              <p className="mt-1 text-xs text-emerald-800">
                Preview the exact AI WhatsApp reply before connecting Meta API.
              </p>
              <input
                value={waTestMsg}
                onChange={(e) => setWaTestMsg(e.target.value)}
                className="mt-3 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-xs"
              />
              <button
                type="button"
                disabled={waTestBusy}
                onClick={async () => {
                  setWaTestBusy(true);
                  try {
                    const res = await fetch("/api/webhooks/whatsapp-bot", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        from: "919876543210",
                        text: waTestMsg,
                        config,
                      }),
                    });
                    const data = (await res.json()) as {
                      mode: string;
                      reply: string;
                      engine: string;
                    };
                    setWaTestResult(data);
                  } finally {
                    setWaTestBusy(false);
                  }
                }}
                className="mt-3 w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white disabled:opacity-60"
              >
                {waTestBusy ? "Simulating..." : "Simulate Incoming WhatsApp Message →"}
              </button>

              {waTestResult && (
                <div className="mt-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {waTestResult.mode.toUpperCase()} · {waTestResult.engine}
                  </span>
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-800">
                    {waTestResult.reply}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "channel" && channelMode === "instagram" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-2xl border border-fuchsia-200 bg-white p-5">
                <h2 className="text-base font-extrabold text-slate-950">
                  Reel Comment Keyword-to-DM Triggers
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  ManyChat-style automation: when followers comment a keyword, AI replies publicly
                  AND sends a persuasive closer DM!
                </p>

                <div className="mt-3 space-y-2.5">
                  {(config.instagramTriggers || []).map((tr) => (
                    <div
                      key={tr.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <div>
                        <span className="inline-block rounded-full bg-fuchsia-100 px-2.5 py-0.5 text-[10px] font-extrabold text-fuchsia-800">
                          Keyword: {tr.keyword}
                        </span>
                        <p className="mt-1 text-[11px] text-slate-600">
                          <strong>Public Reply:</strong> {tr.commentReply}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-800">
                          <strong>DM Opener:</strong> {tr.dmOpening}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteInstagramTrigger(tr.id)}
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
                    if (!igKeyword.trim() || !igCommentReply.trim()) return;
                    addInstagramTrigger({
                      keyword: igKeyword.trim().toUpperCase(),
                      commentReply: igCommentReply.trim(),
                      dmOpening: igDmOpening.trim() || "Hi! Details & today's offer below:",
                    });
                    setIgKeyword("");
                    setIgCommentReply("");
                    setIgDmOpening("");
                    showToast("Instagram Reel trigger added!");
                  }}
                  className="mt-3 space-y-2 rounded-xl border border-dashed border-fuchsia-200 bg-fuchsia-50/40 p-3"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      value={igKeyword}
                      onChange={(e) => setIgKeyword(e.target.value)}
                      placeholder="Keyword (e.g. OFFER)"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold uppercase"
                    />
                    <input
                      value={igCommentReply}
                      onChange={(e) => setIgCommentReply(e.target.value)}
                      placeholder="Public reply ({username} ok)"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:col-span-2"
                    />
                  </div>
                  <input
                    value={igDmOpening}
                    onChange={(e) => setIgDmOpening(e.target.value)}
                    placeholder="Instant DM opening message..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-fuchsia-700 px-4 py-1.5 text-xs font-bold text-white"
                  >
                    + Add Reel Trigger
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Instagram Meta Webhook & Bio Link
                </h2>
                <div className="mt-2 space-y-2 text-xs">
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={igWebhookUrl}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(igWebhookUrl);
                        showToast("IG Webhook URL copied!");
                      }}
                      className="rounded-xl bg-slate-950 px-3.5 py-2 font-bold text-white"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Verify Token:{" "}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-bold">
                      {config.instagramVerifyToken || "scaleflow_ig_bot_2026"}
                    </code>{" "}
                    · Bio Link:{" "}
                    <Link
                      href="/bot/live?channel=instagram"
                      target="_blank"
                      className="font-bold text-fuchsia-700 underline"
                    >
                      /bot/live?channel=instagram
                    </Link>
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Reel Comment -> DM Simulator */}
            <div className="rounded-2xl border border-fuchsia-200 bg-fuchsia-50/40 p-5 lg:col-span-5">
              <h2 className="text-sm font-extrabold text-slate-950">
                Reel Comment → Auto-DM Simulator
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Type a sample Reel comment below to test public reply + AI closer DM!
              </p>
              <input
                value={igTestComment}
                onChange={(e) => setIgTestComment(e.target.value)}
                placeholder="e.g. PRICE please"
                className="mt-3 w-full rounded-xl border border-fuchsia-200 bg-white px-3 py-2.5 text-xs font-semibold"
              />
              <button
                type="button"
                disabled={igTestBusy}
                onClick={async () => {
                  setIgTestBusy(true);
                  try {
                    const res = await fetch("/api/webhooks/instagram-bot", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        eventType: "comment",
                        username: "@rahul_jaipur",
                        commentText: igTestComment,
                        config,
                      }),
                    });
                    const data = await res.json();
                    setIgTestResult(data);
                  } finally {
                    setIgTestBusy(false);
                  }
                }}
                className="mt-3 w-full rounded-xl bg-fuchsia-700 py-2.5 text-xs font-bold text-white disabled:opacity-60"
              >
                {igTestBusy ? "Simulating..." : "Simulate Reel Comment →"}
              </button>

              {igTestResult && (
                <div className="mt-4 space-y-2.5">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[10px] font-bold uppercase text-fuchsia-700">
                      1. Public Comment Reply {igTestResult.matchedKeyword ? `(Matched: ${igTestResult.matchedKeyword})` : ""}
                    </p>
                    <p className="mt-1 text-xs text-slate-800">{igTestResult.publicCommentReply}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-emerald-800">
                      2. Instant AI DM Sent ({igTestResult.engine})
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs text-slate-900">
                      {igTestResult.dmCloserReply}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "channel" && channelMode === "voice_qr" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-extrabold text-slate-950">
                  Multi-Location QR Standee Studio
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Generate separate Voice AI QR codes for Counter, Poster, Visiting Card & Expo
                  Stall — know exactly where every lead came from!
                </p>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {qrLocations.map((loc) => (
                    <div
                      key={loc.id}
                      onClick={() => setSelectedLocId(loc.id)}
                      className={`cursor-pointer rounded-xl border p-3.5 transition ${
                        activeQrLoc?.id === loc.id
                          ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100"
                          : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-slate-950">{loc.label}</p>
                          <p className="text-[10px] text-slate-500">
                            {loc.placement} · {loc.scans} scans
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteQrLocation(loc.id);
                          }}
                          className="rounded p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newQrLabel.trim()) return;
                    addQrLocation({
                      label: newQrLabel.trim(),
                      placement: newQrPlacement.trim() || "Standee",
                    });
                    setNewQrLabel("");
                    showToast("New QR location added!");
                  }}
                  className="mt-4 flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    value={newQrLabel}
                    onChange={(e) => setNewQrLabel(e.target.value)}
                    placeholder="Location (e.g. Branch 2 Counter)"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <input
                    value={newQrPlacement}
                    onChange={(e) => setNewQrPlacement(e.target.value)}
                    placeholder="Placement (Poster / Card)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:w-40"
                  />
                  <button
                    type="submit"
                    className="brand-bg rounded-xl px-4 py-2 text-xs font-bold text-white"
                  >
                    + Add QR
                  </button>
                </form>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center lg:col-span-5">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold text-indigo-700">
                <Mic className="h-3 w-3" /> Voice AI Standee · {activeQrLoc?.label || "Counter"}
              </span>
              <h3 className="mt-3 text-lg font-extrabold text-slate-950">{config.businessName}</h3>
              <p className="text-xs text-slate-500">
                Scan &amp; speak in Hindi / Hinglish — get instant rates &amp; offers!
              </p>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Voice AI QR Standee"
                  className="mx-auto mt-4 h-48 w-48 rounded-2xl border border-slate-200 p-2"
                />
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`${locSlug}-voice-ai-qr.png`}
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
                <Link
                  href={`/bot/${config.slug || "live"}?mode=voice&loc=${encodeURIComponent(locSlug)}`}
                  target="_blank"
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700"
                >
                  Test Voice Page →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* TAB: BOT BUILDER & TRAINING */}
        {tab === "builder" && (
          <div>
            <BusinessBrainStudio onToast={showToast} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  1-Click Indian Industry Presets
                </h2>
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

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">Bot Identity & Selling Style</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">Business Name</label>
                    <input
                      value={config.businessName}
                      onChange={(e) => updateConfig({ businessName: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">Bot Name</label>
                    <input
                      value={config.botName}
                      onChange={(e) => updateConfig({ botName: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">City</label>
                    <input
                      value={config.city}
                      onChange={(e) => updateConfig({ city: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">WhatsApp (91...)</label>
                    <input
                      value={config.whatsappNumber}
                      onChange={(e) => updateConfig({ whatsappNumber: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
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
                    Speciality / USP (Bot uses this to convince buyers!)
                  </label>
                  <input
                    value={config.usp || ""}
                    onChange={(e) => updateConfig({ usp: e.target.value })}
                    placeholder="e.g. 10+ years trusted, transparent rates, 24×7 support"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">
                      Address / Location
                    </label>
                    <input
                      value={config.address || ""}
                      onChange={(e) => updateConfig({ address: e.target.value })}
                      placeholder="Full shop/office address"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">
                      Shop / Office Timings
                    </label>
                    <input
                      value={config.timings || ""}
                      onChange={(e) => updateConfig({ timings: e.target.value })}
                      placeholder="Mon–Sat, 10 AM – 8 PM"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Offer Banner</label>
                  <input
                    value={config.offerBanner}
                    onChange={(e) => updateConfig({ offerBanner: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Welcome Message</label>
                  <textarea
                    rows={2}
                    value={config.welcomeMessage}
                    onChange={(e) => updateConfig({ welcomeMessage: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Products / Offers Trained ({config.products.length})
                </h2>
                <div className="mt-3 space-y-3">
                  {config.products.map((p) => {
                    const isEditing = editingProdId === p.id;
                    return (
                      <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        {isEditing ? (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <input
                                value={p.name}
                                onChange={(e) => updateProduct(p.id, { name: e.target.value })}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                                placeholder="Name"
                              />
                              <input
                                type="number"
                                value={p.price}
                                onChange={(e) =>
                                  updateProduct(p.id, { price: Number(e.target.value) || 0 })
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                                placeholder="Price ₹"
                              />
                              <input
                                value={p.billingLabel}
                                onChange={(e) =>
                                  updateProduct(p.id, { billingLabel: e.target.value })
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                placeholder="per month / package"
                              />
                            </div>
                            <input
                              value={p.benefit}
                              onChange={(e) => updateProduct(p.id, { benefit: e.target.value })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              placeholder="Key Benefit"
                            />
                            <input
                              value={p.lossWithout}
                              onChange={(e) =>
                                updateProduct(p.id, { lossWithout: e.target.value })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              placeholder="Loss Without Buying"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProdId(null);
                                showToast("Product updated live!");
                              }}
                              className="brand-bg rounded-lg px-3.5 py-1.5 text-[11px] font-bold text-white"
                            >
                              ✓ Save Changes
                            </button>
                          </div>
                        ) : (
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
                            <div className="flex shrink-0 gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingProdId(p.id)}
                                aria-label="Edit product"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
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
                        )}
                      </div>
                    );
                  })}
                </div>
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
                  <p className="text-[11px] font-bold text-indigo-700">+ Add New Offer</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      placeholder="Offer Name *"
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
                      placeholder="per month / package"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    value={newProdBenefit}
                    onChange={(e) => setNewProdBenefit(e.target.value)}
                    placeholder="Key Benefit"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <input
                    value={newProdLoss}
                    onChange={(e) => setNewProdLoss(e.target.value)}
                    placeholder="Loss Without Buying"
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

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Objection Rebuttal Playbook ({config.objections.length})
                </h2>
                <div className="mt-3 space-y-2">
                  {config.objections.map((o) => {
                    const isEditing = editingObjId === o.id;
                    return (
                      <div
                        key={o.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                      >
                        {isEditing ? (
                          <div className="space-y-2">
                            <input
                              value={o.trigger}
                              onChange={(e) => updateObjection(o.id, { trigger: e.target.value })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                              placeholder="Trigger keywords"
                            />
                            <textarea
                              rows={2}
                              value={o.response}
                              onChange={(e) => updateObjection(o.id, { response: e.target.value })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              placeholder="Bot reply"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setEditingObjId(null);
                                showToast("Objection reply updated!");
                              }}
                              className="brand-bg rounded-lg px-3 py-1 text-[11px] font-bold text-white"
                            >
                              ✓ Save Reply
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[11px] font-bold text-indigo-700">
                                When buyer says: &ldquo;{o.trigger}&rdquo;
                              </p>
                              <p className="mt-0.5 text-xs text-slate-700">{o.response}</p>
                            </div>
                            <div className="flex shrink-0 gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingObjId(o.id)}
                                aria-label="Edit objection"
                                className="rounded-lg p-1 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteObjection(o.id)}
                                aria-label="Delete objection"
                                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newObjTrigger.trim() || !newObjResp.trim()) return;
                    addObjection({ trigger: newObjTrigger.trim(), response: newObjResp.trim() });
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
          </div>
        )}

        {/* TAB: LIVE AI SIMULATOR (WITH VOICE MIC & AUDIO) */}
        {tab === "simulator" && (
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">
                  Live Sales Funnel Stage
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSpeakOut((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-700"
                  >
                    {speakOut ? <Volume2 className="h-3 w-3 text-emerald-600" /> : <VolumeX className="h-3 w-3" />}
                    {speakOut ? "Voice ON" : "Voice OFF"}
                  </button>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                    Engine: {simEngine === "gemini" ? "Gemini AI Live" : "Smart Closer"}
                  </span>
                </div>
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

            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between bg-slate-950 px-5 py-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl">
                    <HeaderIcon className="h-4 w-4 text-white" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">{config.botName}</p>
                    <p className="text-[10px] text-emerald-300">
                      {meta.title} · Strict Sales Guardrails ON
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
                        requirement: `Simulator test (${channelMode})`,
                        intent: "Hot",
                        sourceSlug: channelMode,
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

              <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-4 py-2">
                {[
                  "Price zyada hai",
                  "Nahi lene par kya loss hoga?",
                  "Booking / Demo karna hai",
                  "Aaj cricket kaun jeetega?",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendSimMessage(prompt)}
                    className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[10px] font-bold text-slate-700 hover:bg-indigo-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendSimMessage(simInput);
                }}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
              >
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-label="Speak in Hinglish"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                    listening
                      ? "animate-pulse bg-rose-600 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50"
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <input
                  value={simInput}
                  onChange={(e) => setSimInput(e.target.value)}
                  placeholder={listening ? "Listening..." : "Type or tap Mic to speak..."}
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

        {/* TAB: CAPTURED LEADS & ROI */}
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
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {lead.sourceSlug}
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
                            notes: `Captured by ${meta.title} (${lead.sourceSlug}): ${lead.requirement}`,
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
      </main>
    </div>
  );
}
