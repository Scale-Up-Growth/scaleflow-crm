"use client";

import { useState } from "react";
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function ContactClient() {
  const { state, addEnquiry } = useAppStore();
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    addEnquiry({
      type: "Contact",
      product: "General Enquiry",
      name: name.trim(),
      businessName: businessName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      message: message.trim(),
    });
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
      <SiteHeader />

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="brand-text text-xs font-bold uppercase tracking-widest">Contact Us</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Let&apos;s simplify your business operations.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Reach out for demos, custom integrations, agency partnerships, or billing support.
              {` ${state.brand.brandName}`} is owned and operated by{" "}
              <strong className="text-slate-900">{state.brand.legalEntity}</strong>.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <Phone className="brand-text mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">Phone</p>
                  <p className="text-sm font-semibold text-slate-900">{state.brand.supportPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <Mail className="brand-text mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">Email</p>
                  <p className="text-sm font-semibold text-slate-900">{state.brand.supportEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <MapPin className="brand-text mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">Legal Entity & Address</p>
                  <p className="text-sm font-semibold text-slate-900">{state.brand.legalEntity}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{state.brand.address}</p>
                </div>
              </div>
              <a
                href={`https://wa.me/${state.brand.whatsappNumber}?text=${encodeURIComponent(
                  `Hi, I want to know more about ${state.brand.brandName}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp Now
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              {sent ? (
                <div className="py-12 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                  <h2 className="mt-4 text-2xl font-bold text-slate-950">Message Received!</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    Your enquiry is live inside the Owner Admin Panel. We will contact you shortly.
                  </p>
                  <button
                    onClick={() => {
                      setSent(false);
                      setName("");
                      setPhone("");
                      setMessage("");
                    }}
                    className="brand-bg mt-6 rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <>
                  <h2 className="text-xl font-bold text-slate-950">Send us a message</h2>
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your Name *"
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                      <input
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Business Name"
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone / WhatsApp (+91) *"
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email Address"
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your team size or software requirement..."
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                    <button
                      type="submit"
                      className="brand-bg w-full rounded-xl px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20"
                    >
                      Submit Message
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
