"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  MessageCircle,
  Mic,
  MicOff,
  PhoneCall,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import {
  generateAiAssistantReply,
  getContextQuickQuestions,
  type AiReply,
} from "@/lib/product-guides";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  reply?: AiReply;
  engine?: "gemini" | "smart-local";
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

export function AiSupportChatbot() {
  const { state, addEnquiry } = useAppStore();
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<"hinglish" | "en">("hinglish");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakOut, setSpeakOut] = useState(false);
  const [liveEngine, setLiveEngine] = useState<"gemini" | "smart-local">("smart-local");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [showLeadCard, setShowLeadCard] = useState(false);
  const [leadSent, setLeadSent] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadCity, setLeadCity] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  // Welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "bot",
          text:
            lang === "hinglish"
              ? `Namaste! Main ${state.brand.brandName} ka 24×7 AI Sales & Voice Guide hoon. Type karein ya Mic dabakar Hinglish mein poochiye — sahi software, ROI loss math, pricing aur 7-day free trial!`
              : `Hi! I'm your 24×7 ${state.brand.brandName} AI Sales & Voice Guide. Type or tap the mic to ask about the best software, ROI savings, pricing, or 7-day free trial!`,
        },
      ]);
    }
  }, [lang, messages.length, state.brand.brandName]);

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

  const sendQuery = async (raw: string, pathOverride?: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    const idBase = `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const nextHistory = [...messages, { id: `u-${idBase}`, role: "user" as const, text }];
    setMessages(nextHistory);
    setInput("");
    setBusy(true);

    const activePath = pathOverride || pathname;
    const lower = text.toLowerCase();
    if (
      lower.includes("price") ||
      lower.includes("mehenga") ||
      lower.includes("callback") ||
      lower.includes("offer") ||
      lower.includes("demo") ||
      lower.includes("buy") ||
      lower.includes("trial")
    ) {
      setShowLeadCard(true);
    }

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          pathname: activePath,
          lang,
          brandName: state.brand.brandName,
          products: state.products,
          plans: state.plans,
          productUpdates: state.brand.productUpdates || [],
        }),
      });
      if (!res.ok) throw new Error("chat_api_error");
      const data = (await res.json()) as {
        reply?: string;
        steps?: string[];
        actions?: { label: string; href: string }[];
        engine?: "gemini" | "smart-local";
      };
      if (data.engine) setLiveEngine(data.engine);
      const replyText = data.reply || "How can I help grow your business?";
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${idBase}`,
          role: "bot",
          text: replyText,
          reply: {
            answer: replyText,
            steps: data.steps,
            actions: data.actions,
          },
          engine: data.engine,
        },
      ]);
      speakText(replyText);
    } catch {
      const fallback = generateAiAssistantReply(
        text,
        activePath,
        lang,
        state.products,
        state.plans
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${idBase}`,
          role: "bot",
          text: fallback.answer,
          reply: fallback,
          engine: "smart-local",
        },
      ]);
      speakText(fallback.answer);
    } finally {
      setBusy(false);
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
      setInput("Mera business hai, best AI software kaunsa hai?");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || "";
      setListening(false);
      if (transcript) void sendQuery(transcript);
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

  // Global custom event trigger from Dashboard / Access Guard / Guide Modal
  useEffect(() => {
    const handler = (e: Event) => {
      setOpen(true);
      const custom = e as CustomEvent<{ prompt?: string }>;
      if (custom.detail?.prompt) {
        const prompt = custom.detail.prompt;
        setTimeout(() => {
          void sendQuery(prompt, window.location.pathname);
        }, 120);
      }
    };
    window.addEventListener("scaleflow:open-ai-chat", handler);
    return () => window.removeEventListener("scaleflow:open-ai-chat", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, state.products, state.plans, messages, busy]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, busy, showLeadCard]);

  // Never float our SaaS sales widget on top of a client's own public /bot/[slug] page
  if (pathname.startsWith("/bot/")) return null;

  const quickQuestions = getContextQuickQuestions(pathname, lang);
  const waHref = `https://wa.me/${state.brand.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hi ${state.brand.brandName}, I need help with software selection / setup.`
  )}`;

  return (
    <>
      {/* Floating Trigger Button — Bottom Right */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Guide Chatbot"
          className="no-print brand-bg fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-indigo-500/35 transition hover:-translate-y-0.5"
        >
          <Bot className="h-4 w-4" />
          <span>AI Guide</span>
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
        </button>
      )}

      {/* Chatbot Drawer */}
      {open && (
        <div className="no-print fixed bottom-4 right-4 z-50 flex h-[560px] max-h-[84vh] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-slate-950 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl">
                <Sparkles className="h-4 w-4 text-white" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-extrabold">{state.brand.brandName} AI Guide</p>
                <p className="flex items-center gap-1.5 text-[10px] text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>24×7 AI Sales & Setup</span>
                  {liveEngine === "gemini" && (
                    <span className="rounded bg-indigo-500/40 px-1 py-0.5 text-[9px] font-bold text-indigo-100">
                      Gemini Live
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !speakOut;
                  setSpeakOut(next);
                  if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                aria-label="Toggle voice audio replies"
                className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                {speakOut ? <Volume2 className="h-3.5 w-3.5 text-emerald-300" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setLang((l) => (l === "hinglish" ? "en" : "hinglish"))}
                className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold text-white hover:bg-white/20"
              >
                {lang === "hinglish" ? "Hinglish" : "English"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Guide"
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5">
            {messages.map((m) => (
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
                  <p>{m.text}</p>
                  {m.reply?.steps && m.reply.steps.length > 0 && (
                    <ol className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-700">
                      {m.reply.steps.map((s, idx) => (
                        <li key={idx} className="flex gap-1.5">
                          <span className="font-bold text-indigo-600">{idx + 1}.</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  {m.reply?.actions && m.reply.actions.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.reply.actions.map((a) => (
                        <Link
                          key={a.label}
                          href={a.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100"
                        >
                          {a.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Inline Callback / Offer Lead Capture Card */}
            {showLeadCard && !leadSent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!leadName.trim() || !leadPhone.trim()) return;
                  addEnquiry({
                    type: "Demo",
                    product: "AI Website Chatbot Lead",
                    name: leadName.trim(),
                    businessName: "",
                    phone: leadPhone.trim(),
                    email: "",
                    city: leadCity.trim(),
                    message: `Captured inside website AI Guide (${pathname})`,
                  });
                  setLeadSent(true);
                }}
                className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5"
              >
                <p className="text-[11px] font-extrabold text-emerald-900">
                  {lang === "hinglish"
                    ? "Get Instant Offer / Callback (Zero Spam)"
                    : "Lock Best Offer / Instant Callback"}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    required
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Your Name *"
                    className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] outline-none"
                  />
                  <input
                    required
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder="WhatsApp No. *"
                    className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] outline-none"
                  />
                </div>
                <input
                  value={leadCity}
                  onChange={(e) => setLeadCity(e.target.value)}
                  placeholder="Business / City (optional)"
                  className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-emerald-600 py-2 text-[11px] font-bold text-white"
                >
                  Send Offer on WhatsApp →
                </button>
              </form>
            )}

            {leadSent && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Saved! LAUNCH20 offer & callback team ko bhej diya gaya hai.</span>
              </div>
            )}

            {busy && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-[11px] font-semibold text-indigo-600 shadow-sm">
                  Thinking...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
            {quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendQuery(q)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input with Hinglish Voice Mic */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuery(input);
            }}
            className="flex items-center gap-1.5 border-t border-slate-200 bg-white p-2.5"
          >
            <button
              type="button"
              onClick={toggleMic}
              aria-label="Speak in Hinglish"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                listening
                  ? "animate-pulse bg-rose-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening
                  ? "Listening..."
                  : lang === "hinglish"
                  ? "Type ya Mic dabakar poochiye..."
                  : "Type or tap mic to ask..."
              }
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={busy}
              aria-label="Send message"
              className="brand-bg flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* Footer: Inline Callback + WhatsApp Backup */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-[10px] text-slate-500">
            <button
              type="button"
              onClick={() => {
                setLeadSent(false);
                setShowLeadCard(true);
              }}
              className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:underline"
            >
              <PhoneCall className="h-3 w-3" /> Get Callback / Offer
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
            >
              <MessageCircle className="h-3 w-3" /> WhatsApp Backup
            </a>
          </div>
        </div>
      )}
    </>
  );
}
