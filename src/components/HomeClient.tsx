"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Eye,
  Flame,
  MessageCircle,
  Mic,
  PhoneCall,
  RefreshCcw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { PRODUCT_CATEGORIES } from "@/lib/defaults";
import { getProductRoute } from "@/lib/product-guides";
import { formatINR } from "@/lib/helpers";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { ProductIcon } from "./ProductIcon";
import { WaitlistModal } from "./WaitlistModal";

const HOME_FAQS = [
  {
    q: "How is this different from Zoho CRM and Automate Business?",
    a: "We combine the best of both and fix their biggest flaws: unlike Zoho, there is zero per-user tax and zero enterprise jargon. Start a 7-Day Free Trial (no credit card) and get every software with Setup Videos and a 24×7 AI Guide.",
  },
  {
    q: "Are team users really unlimited on every plan?",
    a: "Yes. Every workspace plan covers your whole sales team without charging ₹800–₹3,000 per extra employee seat.",
  },
  {
    q: "How does Hinglish Voice-to-CRM work?",
    a: "Your salesperson taps the mic button and speaks naturally — e.g. 'Rajesh Sharma, Jaipur se, 2.5 lakh ka deal, kal 11 baje call karna hai'. The app automatically extracts name, city, ₹2,50,000 value, and follow-up time.",
  },
  {
    q: "Do I need Meta WhatsApp API approval to start?",
    a: "No! On Day 1 you can send smart personalized Hinglish/English WhatsApp follow-ups in one click with zero approval wait. Official Meta Cloud API automation plugs in whenever you want 24/7 drips.",
  },
  {
    q: "What makes Live Quotations better than normal PDFs?",
    a: "Every quotation generates a GST PDF plus a live shareable link. Whenever a buyer opens your quotation on WhatsApp, your CRM updates the view count and timestamp so you call at the exact peak moment.",
  },
  {
    q: "When will QR Check-In, HRM, Restaurant & Hotel apps launch?",
    a: "Sales CRM & WhatsApp Follow-up are live now. Join Early Access on QR Check-In, HRM, Restaurant AI, or Hotel Suite to lock founder pricing — priority goes to waitlisted businesses.",
  },
];

export function HomeClient() {
  const { state, auth } = useAppStore();
  const [heroTab, setHeroTab] = useState<"voice" | "quote" | "whatsapp">("voice");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalConfig, setModalConfig] = useState<{
    type: "Demo" | "Waitlist";
    product: string;
  }>({ type: "Demo", product: "Sales CRM & AI" });

  const visibleProducts = state.products.filter((p) => p.status !== "hidden");
  const growthPlan =
    state.plans.find((p) => p.productId === "sales-crm" && p.id === "growth") ||
    state.plans.find((p) => p.id === "growth") ||
    state.plans[0];

  const openModal = (type: "Demo" | "Waitlist", product: string) => {
    setModalConfig({ type, product });
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
      <SiteHeader />

      {/* HERO SECTION */}
      <section className="grid-backdrop relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[760px] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-24 lg:pt-16">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              One Clean AI Workspace · Unlimited Team Users
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.06] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.4rem]">
              Run sales, follow-ups &{" "}
              <span className="brand-text">growth on autopilot.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Most CRMs trap teams in typing, per-user fees, and confusing enterprise menus.{" "}
              <strong className="font-semibold text-slate-900">{state.brand.brandName}</strong>{" "}
              turns Hinglish voice notes into leads, tracks when buyers open quotes, and follows up
              on WhatsApp — in 5 seconds flat.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={auth.user ? "/dashboard" : "/signup?product=sales-crm"}
                className="brand-bg inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:-translate-y-0.5"
              >
                {auth.user ? "Open My Dashboard" : "Start 7-Day Free Trial (No Credit Card Needed)"}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/blueprint"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3.5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100"
              >
                Get Free AI Business Blueprint →
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" /> Unlimited Users Included
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" /> Starting {formatINR(Math.round((state.plans[0]?.annualPrice || 14999) / 12))}/mo (billed annually)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" /> GST Invoice Ready
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> 24-Hour Glitch Fix Guarantee
              </span>
            </div>
          </div>

          {/* Right Interactive 5-Second Playground */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-900/10">
              <div className="flex items-center justify-between border-b border-slate-100 px-3 pb-3 pt-1">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  Interactive Preview · Click a tab
                </span>
              </div>

              {/* Tabs */}
              <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                <button
                  onClick={() => setHeroTab("voice")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                    heroTab === "voice"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Mic className="h-3.5 w-3.5 text-indigo-600" />
                  Voice AI
                </button>
                <button
                  onClick={() => setHeroTab("quote")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                    heroTab === "quote"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5 text-amber-600" />
                  Live Quote
                </button>
                <button
                  onClick={() => setHeroTab("whatsapp")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                    heroTab === "whatsapp"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                  WhatsApp
                </button>
              </div>

              {/* Dynamic Preview Canvas */}
              <div className="mt-3 min-h-[280px] rounded-2xl border border-slate-100 bg-slate-50/70 p-5">
                {heroTab === "voice" && (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/80 p-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                        <Mic className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                          You spoke in Hinglish:
                        </p>
                        <p className="mt-1 text-sm font-medium italic text-slate-800">
                          &ldquo;Rajesh Sharma, Jaipur se, 2.4 lakh ka order, kal 11 baje call karna hai.&rdquo;
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                          Auto-Filled Lead Card ✓
                        </p>
                        <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-700">
                          🔥 Hot · 84/100
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-slate-400">Name</span>
                          <p className="font-semibold text-slate-900">Rajesh Sharma</p>
                        </div>
                        <div>
                          <span className="text-slate-400">City</span>
                          <p className="font-semibold text-slate-900">Jaipur</p>
                        </div>
                        <div>
                          <span className="text-slate-400">Deal Value</span>
                          <p className="font-bold text-emerald-700">₹2,40,000</p>
                        </div>
                        <div>
                          <span className="text-slate-400">Next Follow-Up</span>
                          <p className="font-semibold text-slate-900">Tomorrow, 11:00 AM</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {heroTab === "quote" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-white">
                          <Eye className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-xs font-bold text-amber-900">
                            Buyer Opened Quotation!
                          </p>
                          <p className="text-[11px] text-amber-800">
                            Rajesh Sharma viewed QT-2026-101 · 3 times
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-amber-800 shadow-sm">
                        Just now
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <div>
                          <p className="text-xs font-bold text-slate-900">QT-2026-101</p>
                          <p className="text-[11px] text-slate-500">Sharma Modular Kitchens</p>
                        </div>
                        <p className="text-base font-extrabold text-slate-900">₹2,54,880</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                          GST Ready + PDF
                        </span>
                        <Link
                          href="/quote/qt-101"
                          className="brand-text inline-flex items-center gap-1 text-xs font-bold hover:underline"
                        >
                          Open Live Quote <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {heroTab === "whatsapp" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                        <MessageCircle className="h-4 w-4" /> AI Hinglish Follow-up Writer
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Day 1 Ready
                      </span>
                    </div>
                    <div className="rounded-2xl rounded-tl-sm border border-emerald-200 bg-emerald-50/90 p-4 text-sm leading-relaxed text-slate-800 shadow-sm">
                      &ldquo;Namaste Rajesh ji! {state.brand.brandName} se baat kar raha hoon. Aapne
                      QT-2026-101 (₹2.4L) abhi check kiya — koi size ya delivery sawal ho toh bataiye,
                      main aaj slot confirm karwa deta hoon!&rdquo;
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-700">
                        Instant 1-Click Send
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-600 px-3 py-2 text-center text-xs font-semibold text-white">
                        Cloud API Auto-Drip
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between px-2 pb-1 text-xs text-slate-500">
                <span>7-Day Free Trial · No Credit Card</span>
                <Link
                  href={auth.user ? "/dashboard" : "/signup?product=sales-crm"}
                  className="brand-text font-semibold hover:underline"
                >
                  {auth.user ? "Open Dashboard →" : "Start free trial →"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIZED PRODUCT ECOSYSTEM */}
      <section id="products" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="brand-text text-xs font-bold uppercase tracking-widest">
              One Platform · 3 Business Suites
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Every business tool you need — neatly grouped for your team.
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Pick the exact category your business runs — Sales &amp; Growth, Team &amp; HR, or Hospitality &amp; Events. Zero clutter, one calm design.
            </p>
          </div>

          {/* Interactive Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                selectedCategory === "all"
                  ? "brand-bg border-transparent text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              All Suites ({visibleProducts.length})
            </button>
            {PRODUCT_CATEGORIES.map((cat) => {
              const count = visibleProducts.filter((p) => cat.productIds.includes(p.id)).length;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                    selectedCategory === cat.id
                      ? "brand-bg border-transparent text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {cat.shortLabel} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-12 space-y-12">
          {PRODUCT_CATEGORIES.filter(
            (cat) => selectedCategory === "all" || selectedCategory === cat.id
          ).map((cat) => {
            const catProducts = visibleProducts.filter((p) => cat.productIds.includes(p.id));
            if (catProducts.length === 0) return null;
            return (
              <div key={cat.id}>
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
                  <h3 className="text-xl font-extrabold text-slate-950">{cat.label}</h3>
                  <p className="text-sm text-slate-500">{cat.tagline}</p>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {catProducts.map((product) => {
                    const isLive = product.status === "live";
                    return (
                      <div
                        key={product.id}
                        className={`group flex flex-col rounded-2xl border bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5 ${
                          isLive ? "border-indigo-200 ring-1 ring-indigo-100" : "border-slate-200"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <span
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                              isLive
                                ? "brand-bg text-white shadow-md shadow-indigo-500/20"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            <ProductIcon icon={product.icon} className="h-6 w-6" />
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              isLive
                                ? "bg-emerald-50 text-emerald-700"
                                : product.status === "early_access"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {isLive
                              ? "● Live Now"
                              : product.status === "early_access"
                              ? "Early Access"
                              : "Coming Soon"}
                          </span>
                        </div>

                        <h4 className="mt-5 text-xl font-bold text-slate-950">{product.name}</h4>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                          {product.description}
                        </p>

                        <div className="mt-6 flex items-center gap-3 pt-2">
                          <Link
                            href={`/${product.slug}`}
                            className="brand-text inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                          >
                            Learn more <ArrowRight className="h-4 w-4" />
                          </Link>
                          {isLive ? (
                            <Link
                              href={
                                auth.user
                                  ? getProductRoute(product.id)
                                  : `/signup?product=${product.id}`
                              }
                              className="ml-auto rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                            >
                              {auth.user ? "Open App" : "Free Trial"}
                            </Link>
                          ) : (
                            <button
                              onClick={() => openModal("Waitlist", product.name)}
                              className="ml-auto rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              Join Waitlist
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* DARK OBSIDIAN COMPARISON SECTION */}
      <section className="obsidian-grid bg-slate-950 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Built By Fixing Industry Mistakes
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Powerful like enterprise suites. Simple like WhatsApp.
            </h2>
            <p className="mt-3 text-base text-slate-300">
              We audited legacy enterprise CRMs and local MSME suites — then engineered away every
              hidden fee, broken flow, and confusing setup step.
            </p>
          </div>

          <div className="mt-10 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4 font-semibold">What Matters</th>
                  <th className="px-6 py-4 font-semibold">Enterprise CRMs</th>
                  <th className="px-6 py-4 font-semibold">Typical Local Tools</th>
                  <th className="px-6 py-4 font-bold text-emerald-400">
                    {state.brand.brandName}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-200">
                <tr>
                  <td className="px-6 py-4 font-semibold text-white">Pricing for 15 Users</td>
                  <td className="px-6 py-4 text-slate-400">₹21,000–₹36,000 /mo (+GST)</td>
                  <td className="px-6 py-4 text-slate-400">₹3,599–₹9,599 /mo (AI extra)</td>
                  <td className="px-6 py-4 font-semibold text-emerald-300">
                    {formatINR(growthPlan.annualPrice)} /yr total (Unlimited)
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 font-semibold text-white">Try Before Buying</td>
                  <td className="px-6 py-4 text-slate-400">Complex blank setup</td>
                  <td className="px-6 py-4 text-slate-400">Callback form / Demo gate</td>
                  <td className="px-6 py-4 font-semibold text-emerald-300">
                    30-sec Live Sample Workspace
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 font-semibold text-white">Hinglish Voice-to-CRM</td>
                  <td className="px-6 py-4 text-slate-400">
                    <X className="inline h-4 w-4 text-rose-400" /> Locked / English-only
                  </td>
                  <td className="px-6 py-4 text-slate-400">Locked in ₹5,400/mo tier</td>
                  <td className="px-6 py-4 font-semibold text-emerald-300">
                    <Check className="inline h-4 w-4 text-emerald-400" /> Built into Growth AI
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 font-semibold text-white">Live Quotation Tracking</td>
                  <td className="px-6 py-4 text-slate-400">Complex CPQ setup</td>
                  <td className="px-6 py-4 text-slate-400">Static PDF only</td>
                  <td className="px-6 py-4 font-semibold text-emerald-300">
                    Live View Count + 1-Tap Approve
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 font-semibold text-white">Setup Complexity</td>
                  <td className="px-6 py-4 text-slate-400">Needs ₹1L+ partner</td>
                  <td className="px-6 py-4 text-slate-400">Training webinars needed</td>
                  <td className="px-6 py-4 font-semibold text-emerald-300">
                    Zero jargon · Ready in 5 mins
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* AI & ZERO-FRICTION SUPERPOWERS BENTO */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="brand-text text-xs font-bold uppercase tracking-widest">
            Designed For Real Indian Teams
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Features your sales team will actually enjoy using.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Mic,
              color: "text-indigo-600 bg-indigo-50",
              title: "Bolo aur Lead Save",
              desc: "Tap the mic and speak in Hinglish or English. Name, city, deal value, and next follow-up auto-fill immediately.",
            },
            {
              icon: Eye,
              color: "text-amber-600 bg-amber-50",
              title: "Live Quote Open Alerts",
              desc: "Stop guessing 'quote dekha kya?'. See exact view counts, timestamps, and instant buyer approvals.",
            },
            {
              icon: PhoneCall,
              color: "text-emerald-600 bg-emerald-50",
              title: "1-Thumb Power Calling",
              desc: "Call, WhatsApp, and schedule the next follow-up from one calm mobile-first queue — 50 calls in an hour.",
            },
            {
              icon: Flame,
              color: "text-rose-600 bg-rose-50",
              title: "Smart Hot / Warm / Cold",
              desc: "Automatically flags high-value hot deals and alerts owners about stuck or overdue follow-ups.",
            },
            {
              icon: RefreshCcw,
              color: "text-blue-600 bg-blue-50",
              title: "Duplicate Blocker + Round-Robin",
              desc: "Merges repeat enquiries from IndiaMART/Facebook and distributes new leads evenly across your team.",
            },
            {
              icon: ScanLine,
              color: "text-violet-600 bg-violet-50",
              title: "30-Sec Evening Owner Digest",
              desc: "Read one plain-language summary of today's pipeline, quote opens, and missed rep follow-ups.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-slate-300 hover:shadow-md"
            >
              <span
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}
              >
                <item.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-950">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Owner Super Admin Highlight Strip */}
        <div className="mt-12 rounded-3xl border border-indigo-200 bg-indigo-50/60 p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-8">
          <div className="flex items-start gap-4">
            <span className="brand-bg flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <h3 className="text-xl font-bold text-slate-950">
                100% No-Code Owner Control Panel Included
              </h3>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">
                Change brand name, accent colors, product visibility, pricing, discount coupons,
                blog articles, customers, and waitlist leads — without touching a single line of code.
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="mt-5 inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 lg:mt-0"
          >
            Preview Admin Panel <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* TRUST & SIMPLE NUMBERS */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 text-center sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <p className="text-3xl font-extrabold text-slate-950">∞</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Unlimited Users / Workspace
            </p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-slate-950">30s</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Instant Live Trial
            </p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-slate-950">{visibleProducts.length}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Connected Suite Apps
            </p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-slate-950">100%</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              GST Ready · India Built
            </p>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="brand-text text-xs font-bold uppercase tracking-widest">
            Questions, Answered Simply
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {HOME_FAQS.map((faq, idx) => (
            <div key={faq.q} className="p-5 sm:px-6">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left text-base font-semibold text-slate-900"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                    openFaq === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openFaq === idx && (
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{faq.a}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 24-HOUR GLITCH FIX GUARANTEE */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-indigo-50/60 p-7 shadow-sm sm:p-10">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-extrabold text-emerald-800">
              <ShieldCheck className="h-4 w-4" /> Industry-First Support Promise
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Spot a glitch? We fix it within{" "}
              <span className="text-emerald-700">24 hours — guaranteed.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Big SaaS companies trap you in endless ticket bots for weeks. With{" "}
              <strong className="text-slate-900">{state.brand.brandName}</strong>, report any
              issue or feedback right from your dashboard — we fix it fast and reply directly on
              your Dashboard, Email &amp; WhatsApp.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-sm font-black text-emerald-700">
                1
              </span>
              <h3 className="mt-3 text-base font-extrabold text-slate-950">
                1-Click Report Inside Every App
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Spot a bug or need a small tweak? Tap &ldquo;Report Glitch&rdquo; inside any app
                or your Customer Dashboard in 10 seconds.
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-sm font-black text-indigo-700">
                2
              </span>
              <h3 className="mt-3 text-base font-extrabold text-slate-950">
                Fixed Within 24 Hours
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Direct engineering priority — no endless call-center loops or copy-paste
                excuses. Real fixes pushed live fast.
              </p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-sm font-black text-amber-800">
                3
              </span>
              <h3 className="mt-3 text-base font-extrabold text-slate-950">
                Updates on Dashboard, Email &amp; WhatsApp
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Instant confirmation &amp; official resolution replies from our company email and
                WhatsApp number — full transparency.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL OBSIDIAN CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="obsidian-grid relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-16 text-center text-white sm:px-12">
          <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            Stop losing deals inside WhatsApp groups & spreadsheets.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-slate-300">
            Start your 7-Day Free Trial with zero credit card — get instant access to your
            Customer Dashboard, setup videos, and 24×7 AI onboarding coach.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={auth.user ? "/dashboard" : "/signup?product=sales-crm"}
              className="brand-bg inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5"
            >
              {auth.user ? "Open My Dashboard" : "Start 7-Day Free Trial (No Credit Card Needed)"}{" "}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <Users className="h-4 w-4" /> View Unlimited-User Pricing
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />

      <WaitlistModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultType={modalConfig.type}
        defaultProduct={modalConfig.product}
      />
    </div>
  );
}
