"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, MicOff, Sparkles, X } from "lucide-react";
import { formatINR, parseHinglishVoiceLead } from "@/lib/helpers";
import type { LeadStage } from "@/lib/types";

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SAMPLE_PRESETS = [
  "Rajesh Malhotra, Surat se, 9825011223, 2.5 lakh ka interior order, kal 11 baje call karna hai",
  "Anita Deshmukh from Pune, 9811223399, demo for 75 hazar package, aaj shaam 5 pm",
  "Suresh Patel, Ahmedabad se, 1.2 lakh quotation bhejna hai, parso morning follow up",
];

export function VoiceLeadModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (lead: {
    name: string;
    company: string;
    phone: string;
    email: string;
    city: string;
    source: "Voice AI";
    stage: LeadStage;
    value: number;
    nextFollowUp: string;
    notes: string;
  }) => void;
}) {
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [value, setValue] = useState(0);
  const [stage, setStage] = useState<LeadStage>("New Lead");
  const [nextFollowUp, setNextFollowUp] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const w = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    }
  }, []);

  useEffect(() => {
    if (!transcript.trim()) return;
    const parsed = parseHinglishVoiceLead(transcript);
    setName(parsed.name);
    setPhone(parsed.phone);
    setCity(parsed.city);
    setValue(parsed.value);
    setStage(parsed.stage);
    setNextFollowUp(parsed.nextFollowUp);
  }, [transcript]);

  if (!open) return null;

  const toggleListening = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setSpeechSupported(false);
      return;
    }
    const rec = new SR();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let full = "";
      for (let i = 0; i < e.results.length; i += 1) {
        full += e.results[i][0].transcript + " ";
      }
      setTranscript(full.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      company: "",
      phone: phone.trim() || "9800000000",
      email: "",
      city: city.trim(),
      source: "Voice AI",
      stage,
      value: Number(value) || 0,
      nextFollowUp: nextFollowUp || new Date(Date.now() + 86400000).toISOString().slice(0, 16),
      notes: transcript || "Added via Hinglish Voice-to-CRM",
    });
    setTranscript("");
    setName("");
    setPhone("");
    setCity("");
    setValue(0);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
          <Sparkles className="h-4 w-4" /> Free Built-in AI · Bolo aur Lead Save
        </div>
        <h3 className="mt-1 text-2xl font-extrabold text-slate-950">Hinglish Voice-to-CRM</h3>
        <p className="mt-1 text-xs text-slate-500">
          Speak naturally in Hindi/Hinglish/English — or click a sample below to watch instant auto-fill.
        </p>

        {/* Mic Control */}
        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 sm:flex-row">
          <button
            type="button"
            onClick={toggleListening}
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white shadow-lg transition ${
              listening ? "animate-pulse bg-rose-600" : "brand-bg"
            }`}
            aria-label="Start voice input"
          >
            {listening ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </button>
          <div className="flex-1 text-center sm:text-left">
            <p className="text-sm font-bold text-slate-900">
              {listening ? "Listening... speak clearly (en-IN)" : "Tap mic to speak a new lead"}
            </p>
            <p className="text-xs text-slate-600">
              {speechSupported
                ? 'Example: "Amit Verma, Jaipur se, 2 lakh, kal 11 baje call"'
                : "Browser speech recognition unavailable — type or tap a sample below."}
            </p>
          </div>
        </div>

        {/* Sample One-Click Presets */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SAMPLE_PRESETS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setTranscript(sample)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
            >
              Sample {idx + 1}: {sample.split(",")[0]}
            </button>
          ))}
        </div>

        <textarea
          rows={2}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Transcript appears here (you can also type/paste any Hinglish note)..."
          className="mt-3 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
        />

        {/* Extracted Fields Preview */}
        {transcript.trim() && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <p className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> Auto-Extracted Fields (Editable)
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-slate-500">Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                />
              </div>
              <div>
                <label className="text-slate-500">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                />
              </div>
              <div>
                <label className="text-slate-500">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                />
              </div>
              <div>
                <label className="text-slate-500">Value ({formatINR(value)})</label>
                <input
                  type="number"
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                />
              </div>
              <div>
                <label className="text-slate-500">Stage</label>
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value as LeadStage)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                >
                  <option>New Lead</option>
                  <option>Contacted</option>
                  <option>Demo</option>
                  <option>Quotation Sent</option>
                  <option>Negotiation</option>
                </select>
              </div>
              <div>
                <label className="text-slate-500">Follow-up</label>
                <input
                  type="datetime-local"
                  value={nextFollowUp}
                  onChange={(e) => setNextFollowUp(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                />
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!name.trim()}
            className="brand-bg rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            Save Lead to CRM
          </button>
        </div>
      </div>
    </div>
  );
}
