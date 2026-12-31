"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CreditCard, FileText, Sparkles, Tag } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { PRODUCT_CATEGORIES } from "@/lib/defaults";
import { formatINR } from "@/lib/helpers";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { WaitlistModal } from "./WaitlistModal";
import { ProductIcon } from "./ProductIcon";

export function PricingClient() {
  const { state } = useAppStore();
  const visibleProducts = state.products.filter((p) => p.status !== "hidden");
  const [selectedProductId, setSelectedProductId] = useState(
    visibleProducts[0]?.id || "sales-crm"
  );
  const [billing, setBilling] = useState<"annual" | "monthly">("annual");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPlanName, setSelectedPlanName] = useState("Growth AI");

  const activeProduct =
    visibleProducts.find((p) => p.id === selectedProductId) || visibleProducts[0];
  const productPlans = state.plans.filter(
    (pl) => (pl.productId || "sales-crm") === activeProduct?.id
  );

  const activeCoupon = appliedCouponCode
    ? state.coupons.find(
        (c) =>
          c.active &&
          c.code.toUpperCase() === appliedCouponCode.toUpperCase() &&
          (!c.productId || c.productId === "all" || c.productId === activeProduct?.id)
      )
    : undefined;

  const applyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = couponInput.trim().toUpperCase();
    if (!cleaned) return;
    const match = state.coupons.find((c) => c.active && c.code.toUpperCase() === cleaned);
    if (!match) {
      setAppliedCouponCode(null);
      setCouponMsg("Invalid or expired coupon code.");
      return;
    }
    if (match.productId && match.productId !== "all" && match.productId !== activeProduct?.id) {
      const targetProd = state.products.find((p) => p.id === match.productId);
      setAppliedCouponCode(null);
      setCouponMsg(
        `${match.code} is only valid for ${targetProd?.shortTitle || "another product"}.`
      );
      return;
    }
    setAppliedCouponCode(match.code);
    setCouponMsg(
      match.type === "percent"
        ? `${match.code} applied! ${match.value}% discount reflected below.`
        : `${match.code} applied! ${formatINR(match.value)} off reflected below.`
    );
  };

  const discountedPrice = (base: number) => {
    if (!activeCoupon) return base;
    if (activeCoupon.type === "percent") {
      return Math.max(0, Math.round(base * (1 - activeCoupon.value / 100)));
    }
    return Math.max(0, base - activeCoupon.value);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
      <SiteHeader />

      <section className="grid-backdrop border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <p className="brand-text text-xs font-bold uppercase tracking-widest">
            Transparent Per-Product Pricing
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            Pay only for the software you need.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600">
            Every product has its own honest flat INR pricing with zero per-seat surprises.
            (18% GST extra with valid ITC invoice from {state.brand.legalEntity}.)
          </p>

          {/* Category-Grouped Product Selector Pills */}
          <div className="mx-auto mt-8 grid max-w-5xl grid-cols-1 gap-4 text-left md:grid-cols-3">
            {PRODUCT_CATEGORIES.map((cat) => {
              const catProducts = visibleProducts.filter((p) =>
                cat.productIds.includes(p.id)
              );
              if (catProducts.length === 0) return null;
              return (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                    {cat.label}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {catProducts.map((p) => {
                      const selected = p.id === activeProduct?.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSelectedProductId(p.id);
                            setAppliedCouponCode(null);
                            setCouponMsg(null);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                            selected
                              ? "brand-bg border-transparent text-white shadow-sm"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <ProductIcon icon={p.icon} className="h-3.5 w-3.5" />
                          <span>{p.shortTitle}</span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                              selected
                                ? "bg-white/20 text-white"
                                : p.status === "live"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {p.status === "live" ? "Live" : "Soon"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Annual / Monthly Toggle */}
          <div className="mt-6 inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              onClick={() => setBilling("annual")}
              className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                billing === "annual"
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Annual{" "}
              <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Save 17%
              </span>
            </button>
            <button
              onClick={() => setBilling("monthly")}
              className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                billing === "monthly"
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Monthly
            </button>
          </div>
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600">
            <CreditCard className="h-3.5 w-3.5 text-indigo-600" />
            Pay via Credit Card or UPI Auto-Pay (RBI e-Mandate) — auto-renews effortlessly, cancel anytime.
          </p>

          {/* Coupon Box */}
          <form
            onSubmit={applyCoupon}
            className="mx-auto mt-5 flex max-w-md flex-col items-center gap-2 sm:flex-row"
          >
            <div className="relative w-full">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Have a coupon? Try LAUNCH20"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm uppercase tracking-wide outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <button
              type="submit"
              className="w-full shrink-0 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-auto"
            >
              Apply
            </button>
          </form>
          {couponMsg && (
            <p
              className={`mt-2 text-xs font-semibold ${
                activeCoupon ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {couponMsg}
            </p>
          )}
        </div>
      </section>

      {/* Plans Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {activeProduct && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-950">
                {activeProduct.name} Pricing
              </h2>
              <p className="text-sm text-slate-600">{activeProduct.tagline}</p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                activeProduct.status === "live"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {activeProduct.status === "live"
                ? "● Live Now — Ready to Start"
                : "Early Access — Founder Pricing"}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {productPlans.map((plan) => {
            const showAnnual = billing === "annual" || plan.annualOnly;
            const rawPrice = showAnnual ? plan.annualPrice : plan.monthlyPrice;
            const finalPrice = discountedPrice(rawPrice);
            const heroPrice = showAnnual ? Math.round(finalPrice / 12) : finalPrice;
            const heroRaw = showAnnual ? Math.round(rawPrice / 12) : rawPrice;
            const annualSavings =
              !plan.annualOnly && plan.monthlyPrice > 0
                ? plan.monthlyPrice * 12 - plan.annualPrice
                : 0;
            const savingsPct =
              !plan.annualOnly && plan.monthlyPrice > 0
                ? Math.round((annualSavings / (plan.monthlyPrice * 12)) * 100)
                : 0;

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-3xl border bg-white p-8 ${
                  plan.highlighted
                    ? "border-indigo-500 shadow-2xl shadow-indigo-500/10 ring-2 ring-indigo-500/20"
                    : "border-slate-200 shadow-sm"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      plan.highlighted
                        ? "brand-bg text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {plan.badge}
                  </span>
                  {plan.annualOnly && (
                    <span className="text-[11px] font-semibold text-amber-700">Annual Only</span>
                  )}
                </div>

                <h3 className="mt-5 text-2xl font-extrabold text-slate-950">{plan.name}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{plan.tagline}</p>

                <div className="mt-6 border-y border-slate-100 py-5">
                  <div className="flex items-baseline gap-2">
                    {activeCoupon && (
                      <span className="text-lg font-semibold text-slate-400 line-through">
                        {formatINR(heroRaw)}
                      </span>
                    )}
                    <span className="text-4xl font-extrabold tracking-tight text-slate-950">
                      {formatINR(heroPrice)}
                    </span>
                    <span className="text-sm font-medium text-slate-500">/ month</span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-slate-600">
                    {showAnnual
                      ? `Billed annually (${formatINR(finalPrice)}/yr + 18% GST)`
                      : `Billed monthly (${formatINR(finalPrice)}/mo + 18% GST)`}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                    <CreditCard className="h-3 w-3" /> Credit Card &amp; UPI Auto-Pay Ready
                  </p>
                  {showAnnual && annualSavings > 0 && (
                    <p className="mt-2 flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <Sparkles className="h-3.5 w-3.5" /> Save {formatINR(annualSavings)} (
                      {savingsPct}%) vs monthly
                    </p>
                  )}
                </div>

                <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-700">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 space-y-2.5">
                  <button
                    onClick={() => {
                      setSelectedPlanName(
                        `${activeProduct?.name || "Software"} — ${plan.name} (${
                          showAnnual ? "Annual" : "Monthly"
                        })`
                      );
                      setModalOpen(true);
                    }}
                    className={`w-full rounded-xl px-5 py-3 text-sm font-semibold transition ${
                      plan.highlighted
                        ? "brand-bg text-white shadow-lg shadow-indigo-500/20"
                        : "bg-slate-950 text-white hover:bg-slate-800"
                    }`}
                  >
                    {activeProduct?.status === "live"
                      ? `Start ${plan.name}`
                      : `Lock ${plan.name} Early Access`}
                  </button>
                  {activeProduct?.status === "live" && (
                    <Link
                      href={
                        activeProduct.id === "qr-checkin"
                          ? "/qr-app"
                          : activeProduct.id === "attendance"
                          ? "/attendance-app"
                          : activeProduct.id === "hrm"
                          ? "/hrm-app"
                          : activeProduct.id === "restaurant-software"
                          ? "/restaurant-app"
                          : activeProduct.id === "hotel-management"
                          ? "/hotel-app"
                          : "/app"
                      }
                      className="block w-full rounded-xl border border-slate-200 px-5 py-2.5 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Test Live App First →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm sm:flex-row">
          <div className="flex items-center gap-3 text-slate-600">
            <FileText className="h-5 w-5 text-slate-400" />
            <span>Looking for raw plan specifications for AI tools or procurement?</span>
          </div>
          <Link href="/pricing.md" className="brand-text shrink-0 font-semibold hover:underline">
            Read /pricing.md as text →
          </Link>
        </div>
      </section>

      <SiteFooter />
      <WaitlistModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultType={activeProduct?.status === "live" ? "Demo" : "Waitlist"}
        defaultProduct={selectedPlanName}
      />
    </div>
  );
}
