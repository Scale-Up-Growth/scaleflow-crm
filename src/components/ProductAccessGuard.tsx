"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Clock,
  CreditCard,
  LifeBuoy,
  Lock,
  PlayCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { ProductIcon } from "./ProductIcon";
import { ProductGuideModal } from "./ProductGuideModal";

interface ProductAccessGuardProps {
  productId: string;
  aliasProductIds?: string[];
  children: React.ReactNode;
}

export function ProductAccessGuard({
  productId,
  aliasProductIds = [],
  children,
}: ProductAccessGuardProps) {
  const { state, auth, unlockTrialProduct, requestProductUpgrade } = useAppStore();
  const pathname = usePathname();
  const [guideOpen, setGuideOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(false);

  const product = state.products.find((p) => p.id === productId);
  const productName = product?.name || "Workspace";

  if (auth.loading) {
    return (
      <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-4 text-sm font-bold text-slate-800">Checking workspace access...</p>
        </div>
      </div>
    );
  }

  // 1. Logged-Out Visitor → Free Trial Sign Up / Sign In Gate
  if (!auth.user || !auth.customerAccess) {
    const signupHref = `/signup?product=${encodeURIComponent(productId)}&next=${encodeURIComponent(pathname || "/dashboard")}`;
    const loginHref = `/login?next=${encodeURIComponent(pathname || "/dashboard")}`;

    return (
      <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <CreditCard className="h-3.5 w-3.5" /> 7-Day Free Trial · No Credit Card Needed
            </span>
            <Link href="/" className="text-xs font-semibold text-slate-500 hover:text-slate-900">
              ← Website
            </Link>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <span className="brand-bg flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg shadow-indigo-500/20">
              {product ? (
                <ProductIcon icon={product.icon} className="h-7 w-7" />
              ) : (
                <Sparkles className="h-7 w-7" />
              )}
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-950">{productName}</h1>
              <p className="text-xs font-semibold text-indigo-600">
                {product?.tagline || "AI-Powered Workspace for Indian Businesses"}
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            Apna <strong>7-Day Free Trial</strong> activate karein — koi credit card ya payment
            nahi lagega. Sign up karte hi aapka private cloud workspace, Setup Video, aur 24×7 AI
            Guide turant unlock ho jayenge!
          </p>

          {product && product.features.length > 0 && (
            <ul className="mt-4 space-y-1.5 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs font-semibold text-slate-700">
              {product.features.slice(0, 3).map((f) => (
                <li key={f.title} className="flex items-start gap-2">
                  <span className="text-emerald-600">✓</span>
                  <span>
                    <strong className="text-slate-900">{f.title}</strong> — {f.desc}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={signupHref}
              className="brand-bg inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20"
            >
              Start 7-Day Free Trial (No Credit Card Needed) <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={loginHref}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const access = auth.customerAccess;
  const hasProduct =
    auth.isOwner ||
    access.productIds.includes(productId) ||
    aliasProductIds.some((id) => access.productIds.includes(id));

  // 2. Suspended / Trial Expired Gate
  if (!auth.isOwner && (access.status === "Suspended" || access.status === "Expired")) {
    return (
      <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-2xl">
          <Lock className="mx-auto h-11 w-11 text-rose-500" />
          <h1 className="mt-4 text-xl font-extrabold text-slate-950">
            {access.status === "Expired" ? "Your 7-Day Free Trial Has Ended" : "Account Paused"}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Aapka saara data safe hai! <strong>{productName}</strong> dubara unlock karne ke liye
            koi bhi annual plan activate karein.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/pricing"
              className="brand-bg inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white"
            >
              Upgrade Plan & Unlock →
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to My Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Logged-In Customer Without This Specific Product
  if (!hasProduct) {
    const isTrial = access.status === "Trial";
    return (
      <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-2xl">
          <Lock className="mx-auto h-11 w-11 text-amber-500" />
          <h1 className="mt-4 text-xl font-extrabold text-slate-950">
            {productName} Is Locked
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {isTrial
              ? "Aapka 7-Day Free Trial abhi active hai! Is software ko 1-click mein apne same trial mein try karein."
              : "Yeh software aapke current plan mein included nahi hai. Upgrade karein ya owner ko instant activation request bhejein."}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            {isTrial ? (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await unlockTrialProduct(productId);
                  setBusy(false);
                }}
                className="brand-bg rounded-xl px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
              >
                {busy ? "Unlocking..." : "+ Unlock in My 7-Day Free Trial"}
              </button>
            ) : (
              <>
                <Link
                  href="/pricing"
                  className="brand-bg rounded-xl px-5 py-3 text-sm font-bold text-white"
                >
                  Upgrade to Unlock →
                </Link>
                <button
                  type="button"
                  disabled={requested}
                  onClick={() => {
                    requestProductUpgrade(productId);
                    setRequested(true);
                  }}
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-xs font-bold text-indigo-700 disabled:bg-emerald-50 disabled:text-emerald-700"
                >
                  {requested ? "Activation Request Sent ✓" : "Request Instant Unlock"}
                </button>
              </>
            )}
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to My Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 4. Unlocked → Slim Persistent Customer Bar + Actual Workspace
  return (
    <div className="flex min-h-screen flex-col">
      <div className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-3 py-2 text-[11px] text-white sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 font-bold text-white transition hover:bg-white/20"
          >
            <ArrowLeft className="h-3 w-3" /> My Dashboard
          </Link>
          <span className="hidden text-slate-400 sm:inline">|</span>
          <span className="font-bold text-slate-200">{productName}</span>
          <span
            suppressHydrationWarning
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              auth.isOwner
                ? "bg-amber-400/20 text-amber-200"
                : access.status === "Trial"
                ? "bg-indigo-400/20 text-indigo-200"
                : "bg-emerald-400/20 text-emerald-200"
            }`}
          >
            {auth.isOwner ? (
              <>
                <ShieldCheck className="h-3 w-3" /> Owner Master Mode
              </>
            ) : (
              <>
                <Clock className="h-3 w-3" />{" "}
                {access.status === "Trial"
                  ? `Trial · ${access.daysLeft}d left`
                  : access.status}
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href="/dashboard#support-hub"
            className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 px-2.5 py-1 font-bold text-amber-200 transition hover:bg-amber-400/30"
          >
            <LifeBuoy className="h-3.5 w-3.5" /> Report Glitch
          </Link>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 font-bold text-emerald-300 transition hover:bg-white/20"
          >
            <PlayCircle className="h-3.5 w-3.5" /> Setup Video
          </button>
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("scaleflow:open-ai-chat", {
                  detail: { prompt: `Guide me step-by-step on how to use ${productName}` },
                })
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-2.5 py-1 font-bold text-white transition hover:bg-indigo-400"
          >
            <Bot className="h-3.5 w-3.5" /> Ask AI
          </button>
        </div>
      </div>

      <div className="flex-1">{children}</div>

      <ProductGuideModal productId={guideOpen ? productId : null} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
