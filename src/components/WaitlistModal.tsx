"use client";

import { useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { useAppStore } from "@/lib/store";

export function WaitlistModal({
  open,
  onClose,
  defaultType = "Demo",
  defaultProduct = "Sales CRM & AI",
}: {
  open: boolean;
  onClose: () => void;
  defaultType?: "Demo" | "Waitlist" | "Contact";
  defaultProduct?: string;
}) {
  const { state, addEnquiry } = useAppStore();
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    addEnquiry({
      type: defaultType,
      product: defaultProduct,
      name: name.trim(),
      businessName: businessName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      message: message.trim(),
    });
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setName("");
    setBusinessName("");
    setPhone("");
    setEmail("");
    setCity("");
    setMessage("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
        <button
          onClick={resetAndClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900">
              {defaultType === "Waitlist" ? "You're on the Priority List!" : "Request Received!"}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Saved directly to the <strong>{state.brand.brandName}</strong> Owner Admin Panel. We will
              reach out on WhatsApp at <strong>{phone}</strong> shortly.
            </p>
            <button
              onClick={resetAndClose}
              className="brand-bg mt-6 inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-semibold text-white transition"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <p className="brand-text text-xs font-semibold uppercase tracking-wider">
              {defaultType === "Waitlist" ? "Early Access Waitlist" : "Book a 1-on-1 Walkthrough"}
            </p>
            <h3 className="mt-1 text-2xl font-bold text-slate-900">{defaultProduct}</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              {defaultType === "Waitlist"
                ? "Lock founder launch pricing before public release. Zero spam."
                : "Get a crisp 15-minute live walkthrough tailored to your business."}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name *"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Business Name"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="WhatsApp Number (+91) *"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (e.g. Jaipur)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work Email (optional)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />

              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Team size or biggest challenge (optional)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />

              <button
                type="submit"
                className="brand-bg w-full rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition"
              >
                {defaultType === "Waitlist" ? "Join Early Access" : "Confirm Demo Request"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
