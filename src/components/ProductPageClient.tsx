"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getProductRoute } from "@/lib/product-guides";
import { formatINR } from "@/lib/helpers";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { ProductIcon } from "./ProductIcon";
import { WaitlistModal } from "./WaitlistModal";

export function ProductPageClient({ productId }: { productId: string }) {
  const { state, auth } = useAppStore();
  const product = state.products.find((p) => p.id === productId) || state.products[0];
  const isLive = product.status === "live";
  const productPlans = state.plans.filter((pl) => (pl.productId || "sales-crm") === product.id);
  const [modalOpen, setModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
      <SiteHeader />

      {/* Product Hero */}
      <section className="grid-backdrop border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700">
            <span
              className={`h-2 w-2 rounded-full ${
                isLive ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {isLive
              ? "Live Now · 7-Day Free Trial (No Credit Card Needed)"
              : product.status === "early_access"
              ? "Early Access · Founder Pricing Open"
              : "Coming Soon · Join Priority Waitlist"}
          </div>
          {product.id !== "restaurant-software" && product.id !== "hotel-management" && (
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
                ✓ Works for Every Business &amp; Industry
              </span>
            </div>
          )}

          <div className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-2xl brand-bg text-white shadow-lg shadow-indigo-500/20">
            <ProductIcon icon={product.icon} className="h-8 w-8" />
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            {product.name}
          </h1>
          <p className="brand-text mt-3 text-lg font-semibold sm:text-xl">{product.tagline}</p>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            {product.description}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {isLive ? (
              <>
                <Link
                  href={auth.user ? getProductRoute(product.id) : `/signup?product=${product.id}`}
                  className="brand-bg inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition"
                >
                  {auth.user ? "Open Workspace" : "Start 7-Day Free Trial (No Credit Card Needed)"}{" "}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <button
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Book 15-Min Demo
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setModalOpen(true)}
                  className="brand-bg inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition"
                >
                  Join Early Access Waitlist <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  href={auth.user ? "/dashboard" : "/signup?product=sales-crm"}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Try Live Sales CRM
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-slate-950">
          Built to Save Hours Every Single Day
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {product.features.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <span className="brand-soft-bg brand-text inline-flex h-8 w-8 items-center justify-center rounded-lg">
                <Check className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Product Pricing Preview */}
      {productPlans.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="brand-text text-xs font-bold uppercase tracking-widest">
              {isLive ? "Transparent INR Pricing" : "Founder Early Access Pricing"}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-950 sm:text-3xl">
              {product.shortTitle} Plans
            </h2>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {productPlans.map((pl) => (
              <div
                key={pl.id}
                className={`rounded-2xl border bg-white p-6 ${
                  pl.highlighted ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200"
                }`}
              >
                <p className="text-xs font-bold uppercase text-indigo-600">{pl.name}</p>
                <p className="mt-2 text-3xl font-extrabold text-slate-950">
                  {formatINR(Math.round(pl.annualPrice / 12))}
                  <span className="text-xs font-medium text-slate-500"> / mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Billed annually ({formatINR(pl.annualPrice)}/yr + 18% GST) · Auto-Pay ready
                </p>
                <p className="mt-3 text-xs text-slate-600">{pl.tagline}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link href="/pricing" className="brand-text text-sm font-semibold hover:underline">
              Compare full pricing & apply launch coupons →
            </Link>
          </div>
        </section>
      )}

      {/* Ideal Use Cases */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <p className="brand-text text-xs font-bold uppercase tracking-widest">Who It&apos;s For</p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-950">
            Tailored For Real Indian Businesses
          </h2>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {product.useCases.map((u) => (
              <span
                key={u}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800"
              >
                {u}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Product FAQs */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-extrabold text-slate-950">
          {product.shortTitle} FAQs
        </h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {product.faqs.map((faq, idx) => (
            <div key={faq.q} className="p-5">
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

      <SiteFooter />
      <WaitlistModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultType={isLive ? "Demo" : "Waitlist"}
        defaultProduct={product.name}
      />
    </div>
  );
}
