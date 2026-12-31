"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardPaste, X } from "lucide-react";
import { formatINR, parseHinglishVoiceLead } from "@/lib/helpers";
import type { LeadStage } from "@/lib/types";

const PASTE_SAMPLES = [
  {
    label: "IndiaMART SMS",
    text: "Deepak Bansal, Company: Bansal Agro Industries, Ludhiana, 9876543210, deepak@bansalagro.in, Requirement: 3.5 lakh bulk packaging quotation needed tomorrow 11 am",
  },
  {
    label: "WhatsApp Enquiry",
    text: "Ritu Sharma, Company: Spark Interiors, Pune, +91 9822334455, need CRM demo for 1.8 lakh package, call kal 4 pm",
  },
];

export function SmartPasteModal({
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
    source: "WhatsApp";
    stage: LeadStage;
    value: number;
    nextFollowUp: string;
    notes: string;
  }) => void;
}) {
  const [rawText, setRawText] = useState("");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [value, setValue] = useState(0);
  const [stage, setStage] = useState<LeadStage>("New Lead");
  const [nextFollowUp, setNextFollowUp] = useState("");

  useEffect(() => {
    if (!rawText.trim()) return;
    const p = parseHinglishVoiceLead(rawText);
    setName(p.name);
    setCompany(p.company);
    setPhone(p.phone);
    setEmail(p.email);
    setCity(p.city);
    setValue(p.value);
    setStage(p.stage);
    setNextFollowUp(p.nextFollowUp);
  }, [rawText]);

  if (!open) return null;

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      company: company.trim(),
      phone: phone.trim() || "9800000000",
      email: email.trim(),
      city: city.trim(),
      source: "WhatsApp",
      stage,
      value: Number(value) || 0,
      nextFollowUp: nextFollowUp || new Date(Date.now() + 86400000).toISOString().slice(0, 16),
      notes: rawText.trim(),
    });
    setRawText("");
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

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
          <ClipboardPaste className="h-4 w-4" /> ₹0-Cost Smart Extractor
        </div>
        <h3 className="mt-1 text-2xl font-extrabold text-slate-950">
          Paste WhatsApp / IndiaMART Text
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Paste any messy WhatsApp chat, IndiaMART SMS, or visiting card text — fields auto-extract instantly.
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {PASTE_SAMPLES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setRawText(s.text)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
            >
              Try {s.label} Sample
            </button>
          ))}
        </div>

        <textarea
          rows={3}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Paste enquiry message, email signature, or SMS text here..."
          className="mt-3 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
        />

        {rawText.trim() && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> Extracted Lead Fields (Editable)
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
                <label className="text-slate-500">Company</label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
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
                <label className="text-slate-500">Email</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!name.trim()}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            Save Lead to CRM
          </button>
        </div>
      </div>
    </div>
  );
}
