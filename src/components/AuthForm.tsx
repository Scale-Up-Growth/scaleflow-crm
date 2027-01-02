"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cloud,
  CreditCard,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { LIVE_PRODUCT_IDS } from "@/lib/product-guides";

const BUSINESS_TYPES = [
  "Digital Marketing / Agency",
  "Real Estate / Builder",
  "Manufacturing / B2B Trader",
  "Retail Shop / Showroom",
  "Jewellery / Fashion / Boutique",
  "Salon / Beauty / Spa",
  "Gym / Fitness / Yoga Studio",
  "Clinic / Dental / Diagnostic",
  "Coaching / Education / Institute",
  "Solar / Hardware / Electronics",
  "CA / Legal / Consulting Firm",
  "Travel / Tour / Transport",
  "Hotel / Resort / Homestay",
  "Restaurant / Cafe / Cloud Kitchen",
  "Events / Wedding / Party Venue",
  "D2C Brand / E-commerce",
  "Other / My Own Business (Custom)",
];

const TEAM_SIZES = ["1–5", "6–15", "16–50", "50+"];

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { state, signIn, signUp } = useAppStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const urlProduct = searchParams.get("product") || "";

  const liveProducts = state.products.filter(
    (p) => p.status === "live" && (LIVE_PRODUCT_IDS as readonly string[]).includes(p.id)
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [customBusinessType, setCustomBusinessType] = useState("");
  const [teamSize, setTeamSize] = useState("1–5");
  const [selectedProducts, setSelectedProducts] = useState<string[]>(["sales-crm"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmedMsg, setConfirmedMsg] = useState("");

  useEffect(() => {
    const urlProducts = searchParams.get("products");
    if (urlProducts) {
      const valid = urlProducts
        .split(",")
        .map((x) => x.trim())
        .filter((x) => (LIVE_PRODUCT_IDS as readonly string[]).includes(x));
      if (valid.length > 0) setSelectedProducts(valid);
    } else if (urlProduct && (LIVE_PRODUCT_IDS as readonly string[]).includes(urlProduct)) {
      setSelectedProducts([urlProduct]);
    }
    const qName = searchParams.get("name");
    const qBiz = searchParams.get("business");
    const qPhone = searchParams.get("phone");
    const qEmail = searchParams.get("email");
    const qIndustry = searchParams.get("industry");
    const qTeam = searchParams.get("team");
    if (qName) setName(qName);
    if (qBiz) setBusinessName(qBiz);
    if (qPhone) setPhone(qPhone);
    if (qEmail) setEmail(qEmail);
    if (qIndustry) {
      if (BUSINESS_TYPES.includes(qIndustry)) {
        setBusinessType(qIndustry);
      } else {
        setBusinessType("Other / My Own Business (Custom)");
        setCustomBusinessType(qIndustry);
      }
    }
    if (qTeam && TEAM_SIZES.includes(qTeam)) setTeamSize(qTeam);
  }, [urlProduct, searchParams]);

  const toggleProduct = (pid: string) => {
    setSelectedProducts((prev) => {
      if (prev.includes(pid)) {
        return prev.length > 1 ? prev.filter((x) => x !== pid) : prev;
      }
      return [...prev, pid];
    });
  };

  const queryCarry = (() => {
    const p = new URLSearchParams();
    if (urlProduct) p.set("product", urlProduct);
    if (searchParams.get("next")) p.set("next", nextPath);
    const s = p.toString();
    return s ? `?${s}` : "";
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setConfirmedMsg("");
    setBusy(true);

    if (mode === "login") {
      const res = await signIn(email, password);
      setBusy(false);
      if (!res.ok) {
        setError(res.error || "Sign in failed.");
        return;
      }
      router.push(nextPath);
      return;
    }

    const resolvedBusinessType =
      businessType === "Other / My Own Business (Custom)" && customBusinessType.trim()
        ? customBusinessType.trim()
        : businessType;

    const res = await signUp({
      email,
      password,
      name,
      businessName,
      phone,
      city,
      businessType: resolvedBusinessType,
      teamSize,
      selectedProducts,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Could not create account.");
      return;
    }
    if (res.needsEmailConfirm) {
      setConfirmedMsg(
        "Verification link aapke email par bhej diya gaya hai! Email confirm karke Sign In karein — aap seedha apne Customer Dashboard (/dashboard) mein aa jayenge."
      );
      return;
    }
    router.push(nextPath);
  };

  return (
    <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div
        className={`w-full rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8 ${
          mode === "signup" ? "max-w-2xl" : "max-w-md"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white">
              {state.brand.brandName.slice(0, 1).toUpperCase()}
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-950">
              {state.brand.brandName}
            </span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <CreditCard className="h-3.5 w-3.5" /> No Credit Card Needed
          </span>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <Link
            href={`/signup${queryCarry}`}
            className={`rounded-xl py-2 text-center text-xs font-bold transition ${
              mode === "signup"
                ? "brand-bg text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Start 7-Day Free Trial
          </Link>
          <Link
            href={`/login${queryCarry}`}
            className={`rounded-xl py-2 text-center text-xs font-bold transition ${
              mode === "login"
                ? "brand-bg text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sign In
          </Link>
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-slate-950">
          {mode === "login"
            ? "Sign in to your Customer Dashboard"
            : "Start your 7-Day Free Trial"}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {mode === "login"
            ? "Access all your unlocked softwares, setup videos, and AI onboarding coach in one place."
            : "No credit card required. Enter your business details below and launch your cloud dashboard in 30 seconds."}
        </p>

        {confirmedMsg ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="mt-2.5 text-sm font-semibold text-emerald-900">{confirmedMsg}</p>
            <Link
              href={`/login${queryCarry}`}
              className="brand-bg mt-4 inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
            >
              Go to Sign In <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "signup" && (
              <>
                {/* Product Selection Pills */}
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                      <Sparkles className="h-3.5 w-3.5" /> Software(s) You Want to Try
                    </label>
                    <span className="text-[10px] font-semibold text-slate-500">
                      Select 1 or more
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {liveProducts.map((prod) => {
                      const active = selectedProducts.includes(prod.id);
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => toggleProduct(prod.id)}
                          className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                            active
                              ? "brand-bg text-white shadow-sm"
                              : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {prod.shortTitle}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name *"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="WhatsApp Number (+91) *"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Business / Company Name *"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City (e.g. Jaipur, Delhi) *"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Business Type / Industry *
                    </label>
                    <select
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                      {BUSINESS_TYPES.map((bt) => (
                        <option key={bt} value={bt}>
                          {bt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Team Size
                    </label>
                    <select
                      value={teamSize}
                      onChange={(e) => setTeamSize(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                      {TEAM_SIZES.map((ts) => (
                        <option key={ts} value={ts}>
                          {ts} Staff
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {businessType === "Other / My Own Business (Custom)" && (
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-indigo-700">
                      Enter Your Business Type *
                    </label>
                    <input
                      required
                      value={customBusinessType}
                      onChange={(e) => setCustomBusinessType(e.target.value)}
                      placeholder="e.g. Modular Kitchens, Optical Shop, Interior Studio..."
                      className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  </div>
                )}
              </>
            )}

            <div className={mode === "signup" ? "grid grid-cols-1 gap-3 sm:grid-cols-2" : "space-y-3.5"}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Work Email *"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "Create Password (min 6 chars) *" : "Password *"}
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="brand-bg w-full rounded-xl py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition disabled:opacity-60"
            >
              {busy
                ? "Please wait..."
                : mode === "login"
                ? "Sign In to My Dashboard →"
                : "Start 7-Day Free Trial (No Credit Card Needed) →"}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-[11px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> 100% Isolated Cloud Data
              </span>
              <span className="inline-flex items-center gap-1">
                <Cloud className="h-3.5 w-3.5 text-indigo-600" /> AI Guided Setup Included
              </span>
            </div>
          </form>
        )}

        <div className="mt-5 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-500">
          <Link href="/" className="font-semibold hover:text-slate-900">
            ← Back to Website
          </Link>
        </div>
      </div>
    </div>
  );
}
