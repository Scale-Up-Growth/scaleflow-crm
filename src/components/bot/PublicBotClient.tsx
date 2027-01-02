"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useBotStore } from "@/lib/bot-store";
import { formatINR } from "@/lib/helpers";

interface Msg {
  id: string;
  role: "user" | "bot";
  text: string;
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

export function PublicBotClient({ slug }: { slug: string }) {
  const { botState, captureBotLead, incrementStats, logUnansweredQuestion } = useBotStore();
  const { config } = botState;
  const searchParams = useSearchParams();
  const isVoiceMode = searchParams.get("mode") === "voice";
  const channel = searchParams.get("channel") || "";
  const loc = searchParams.get("loc") || "";
  const isEmbed = searchParams.get("embed") === "1";

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakOut, setSpeakOut] = useState(isVoiceMode);
  const [showOffers, setShowOffers] = useState(false);
  const [showCapture, setShowCapture] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadReq, setLeadReq] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (msgs.length === 0) {
      setMsgs([{ id: "welcome", role: "bot", text: config.welcomeMessage }]);
    }
  }, [config.welcomeMessage, msgs.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, showCapture]);

  const speakText = (text: string) => {
    if (!speakOut || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ""));
      utter.lang = "en-IN";
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech errors
    }
  };

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    const id = `${Date.now()}`;
    const nextHistory = [...msgs, { id: `u-${id}`, role: "user" as const, text }];
    setMsgs(nextHistory);
    setInput("");
    setBusy(true);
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
        suggestLeadCapture?: boolean;
        unanswered?: boolean;
        stage?: string;
      };
      if (data.stage === "objection") incrementStats({ objections: 1 });
      if (data.unanswered) logUnansweredQuestion(text);
      if (data.suggestLeadCapture) setShowCapture(true);
      const replyText = data.reply || "How can I help you today?";
      setMsgs((prev) => [...prev, { id: `b-${id}`, role: "bot", text: replyText }]);
      speakText(replyText);
    } catch {
      setMsgs((prev) => [
        ...prev,
        {
          id: `b-${id}`,
          role: "bot",
          text: "Network glitch — please try again or message us directly on WhatsApp below!",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const toggleVoiceMic = () => {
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
      setInput("Price zyada hai, kya fayda hoga?");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || "";
      setListening(false);
      if (transcript) void sendMessage(transcript);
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

  const sourceTag = [slug, channel, loc].filter(Boolean).join(":");
  const digits = (config.whatsappNumber || "919876543210").replace(/\D/g, "");
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hi ${config.businessName}, I chatted with ${config.botName}${loc ? ` (${loc} QR)` : ""} and want details / best offer!`
  )}`;

  const headerAccent =
    channel === "instagram"
      ? "bg-gradient-to-r from-fuchsia-900 via-pink-900 to-slate-950"
      : channel === "whatsapp"
      ? "bg-gradient-to-r from-emerald-900 to-slate-950"
      : "bg-slate-950";

  return (
    <div
      className={
        isEmbed
          ? "flex h-screen w-full flex-col bg-white"
          : "flex min-h-screen items-center justify-center bg-slate-100 p-0 sm:p-4"
      }
    >
      <div
        className={
          isEmbed
            ? "flex h-full w-full flex-col overflow-hidden bg-white"
            : "flex h-screen w-full max-w-md flex-col overflow-hidden bg-white shadow-2xl sm:h-[760px] sm:max-h-[94vh] sm:rounded-3xl sm:border sm:border-slate-200"
        }
      >
        {/* Header */}
        <div className={`${headerAccent} px-4 py-3.5 text-white`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="brand-bg flex h-10 w-10 items-center justify-center rounded-2xl">
                <Bot className="h-5 w-5 text-white" />
              </span>
              <div className="leading-tight">
                <h1 className="text-sm font-extrabold">{config.businessName}</h1>
                <p className="flex items-center gap-1 text-[10px] text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {config.botName}
                  {loc ? ` · ${loc}` : channel ? ` · ${channel}` : " · 24×7"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !speakOut;
                  setSpeakOut(next);
                  if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                aria-label="Toggle voice replies"
                className="rounded-xl bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                {speakOut ? <Volume2 className="h-3.5 w-3.5 text-emerald-300" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setShowOffers((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[10px] font-bold hover:bg-white/20"
              >
                Offers {showOffers ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>
          </div>
          {config.offerBanner && (
            <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-1.5 text-[10px] font-bold text-amber-200">
              <Sparkles className="h-3 w-3 shrink-0" /> {config.offerBanner}
            </div>
          )}
        </div>

        {/* Voice-First Counter Banner */}
        {isVoiceMode && (
          <div className="flex items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50 px-3.5 py-2.5">
            <div>
              <p className="text-[11px] font-extrabold text-indigo-950">
                Bol kar poochiye (Hindi / Hinglish / English)
              </p>
              <p className="text-[10px] text-indigo-700">
                {listening ? "Listening... speak now!" : "Tap Mic — type karne ki zaroorat nahi!"}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleVoiceMic}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[11px] font-extrabold text-white shadow-md ${
                listening ? "animate-pulse bg-rose-600" : "brand-bg"
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {listening ? "Stop" : "Speak"}
            </button>
          </div>
        )}

        {/* Expandable Product Offers Strip */}
        {showOffers && (
          <div className="max-h-44 space-y-2 overflow-y-auto border-b border-slate-200 bg-indigo-50/50 p-3">
            {config.products.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-white px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-slate-900">{p.name}</p>
                  <p className="text-[10px] text-slate-500">
                    {formatINR(p.price)} · {p.billingLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowOffers(false);
                    void sendMessage(`Tell me about ${p.name} benefits & loss if I delay`);
                  }}
                  className="brand-bg shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold text-white"
                >
                  Ask
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5">
          {msgs.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                  m.role === "user"
                    ? "brand-bg font-medium text-white"
                    : "border border-slate-200 bg-white text-slate-800"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {busy && (
            <p className="text-[11px] font-semibold text-indigo-600">{config.botName} typing...</p>
          )}

          {/* Inline Lead Capture Card */}
          {showCapture && !submitted && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!leadName.trim() || !leadPhone.trim()) return;
                captureBotLead({
                  name: leadName.trim(),
                  phone: leadPhone.trim(),
                  requirement: leadReq.trim() || `Enquiry via ${sourceTag}`,
                  intent: "Hot",
                  sourceSlug: sourceTag,
                });
                setSubmitted(true);
              }}
              className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5"
            >
              <p className="text-xs font-extrabold text-emerald-900">
                Get Instant Quote & Lock Offer
              </p>
              <input
                required
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Your Name *"
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs outline-none"
              />
              <input
                required
                type="tel"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                placeholder="WhatsApp Number (+91) *"
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs outline-none"
              />
              <input
                value={leadReq}
                onChange={(e) => setLeadReq(e.target.value)}
                placeholder="Requirement / Question (optional)"
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white"
              >
                Send Details & Unlock Offer →
              </button>
            </form>
          )}

          {submitted && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
              <p className="mt-1.5 text-xs font-extrabold text-emerald-900">
                Thank you! Details received — team will WhatsApp you shortly.
              </p>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Quick Prompts */}
        <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
          {[
            "Price zyada hai, kya fayda hoga?",
            "Best option kaunsa hai?",
            "Offer & Booking karna hai",
          ].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void sendMessage(p)}
              className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-indigo-50"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Composer with Voice Mic */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-1.5 border-t border-slate-200 bg-white p-2.5"
        >
          <button
            type="button"
            onClick={toggleVoiceMic}
            aria-label="Speak in Hinglish"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
              listening
                ? "animate-pulse bg-rose-600 text-white"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? "Listening..." : "Type or tap mic to speak..."}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="brand-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

        {/* Bottom Direct WhatsApp */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-500">
          <span>Powered by AI Sales Closer</span>
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
          >
            <MessageCircle className="h-3 w-3" /> Chat on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
