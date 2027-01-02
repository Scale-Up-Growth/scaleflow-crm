"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  CreditCard,
  LifeBuoy,
  Lock,
  LogOut,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Unlock,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { useBotStore } from "@/lib/bot-store";
import {
  BLUEPRINT_STORAGE_KEY,
  computeDashboardSmartSuggestion,
  DISMISSED_SUGGESTIONS_KEY,
  type SavedBlueprint,
} from "@/lib/blueprint-engine";
import {
  getProductRoute,
  LIVE_PRODUCT_IDS,
  parseEmbedVideoUrl,
  PRODUCT_GUIDES,
} from "@/lib/product-guides";
import { formatDateTime, formatShortDate } from "@/lib/helpers";
import type { TicketCategory } from "@/lib/types";
import { ProductIcon } from "@/components/ProductIcon";
import { ProductGuideModal } from "@/components/ProductGuideModal";

const CHECKLIST_ITEMS = [
  {
    id: "profile",
    label: "Business details & trial workspace ready",
    hint: "Your isolated cloud workspace is created automatically.",
  },
  {
    id: "launch",
    label: "Launch your first unlocked software",
    hint: "Open any card below and explore with sample data.",
  },
  {
    id: "video",
    label: "Watch setup video or 5-step quick guide",
    hint: "Learn the entire flow in under 3 minutes — no call needed.",
  },
  {
    id: "ai",
    label: "Ask AI Guide a question about your business",
    hint: "Get instant Hinglish/English setup help anytime.",
  },
];

function getTodayIst(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export function CustomerDashboard() {
  const {
    state,
    auth,
    signOut,
    unlockTrialProduct,
    requestProductUpgrade,
    submitSupportTicket,
  } = useAppStore();
  const { botState } = useBotStore();
  const router = useRouter();

  const [guideModalPid, setGuideModalPid] = useState<string | null>(null);
  const [academyPid, setAcademyPid] = useState<string>("sales-crm");
  const [academyStep, setAcademyStep] = useState<number>(0);
  const [checkedIds, setCheckedIds] = useState<string[]>(["profile"]);
  const [toast, setToast] = useState("");
  const [busyPid, setBusyPid] = useState<string | null>(null);
  const [requestedPids, setRequestedPids] = useState<string[]>([]);
  const [savedBlueprint, setSavedBlueprint] = useState<SavedBlueprint | null>(null);
  const [dismissedTodayMap, setDismissedTodayMap] = useState<Record<string, string>>({});

  // 24-Hour Glitch Fix & Feedback Hub state
  const [tktProductId, setTktProductId] = useState("sales-crm");
  const [tktCategory, setTktCategory] = useState<TicketCategory>("Bug / Glitch");
  const [tktSubject, setTktSubject] = useState("");
  const [tktMessage, setTktMessage] = useState("");
  const [tktBusy, setTktBusy] = useState(false);

  useEffect(() => {
    try {
      const bpRaw = window.localStorage.getItem(BLUEPRINT_STORAGE_KEY);
      if (bpRaw) setSavedBlueprint(JSON.parse(bpRaw) as SavedBlueprint);
      const disRaw = window.localStorage.getItem(DISMISSED_SUGGESTIONS_KEY);
      if (disRaw) {
        const parsed = JSON.parse(disRaw) as unknown;
        // Daily map format: { [suggestionKey]: "YYYY-MM-DD" (IST) }
        // Legacy permanent array format is ignored so suggestions calmly reappear once per day.
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          setDismissedTodayMap(parsed as Record<string, string>);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const dismissSuggestion = (key: string) => {
    const today = getTodayIst();
    setDismissedTodayMap((prev) => {
      const next = { ...prev, [key]: today };
      try {
        window.localStorage.setItem(DISMISSED_SUGGESTIONS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const storageKey = auth.user ? `scaleflow_onboarding_${auth.user.id}` : "";

  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCheckedIds(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const markChecked = (id: string, toggle = false) => {
    setCheckedIds((prev) => {
      const next = toggle
        ? prev.includes(id)
          ? prev.filter((x) => x !== id)
          : [...prev, id]
        : Array.from(new Set([...prev, id]));
      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const openAiCoach = (prompt?: string) => {
    markChecked("ai");
    window.dispatchEvent(
      new CustomEvent("scaleflow:open-ai-chat", {
        detail: { prompt: prompt || "Mera business hai, step-by-step setup guide batao" },
      })
    );
  };

  if (auth.loading) {
    return (
      <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-4 text-sm font-bold text-slate-800">
            Loading your Customer Dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!auth.user || !auth.customerAccess) {
    return (
      <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-2xl">
          <span className="brand-bg mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-black text-white shadow-md">
            {state.brand.brandName.slice(0, 1).toUpperCase()}
          </span>
          <h1 className="mt-5 text-2xl font-extrabold text-slate-950">
            Your Unified Customer Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Start your <strong>7-Day Free Trial (No Credit Card Required)</strong> or sign in to
            access all your unlocked softwares, setup videos, and 24×7 AI onboarding coach.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/signup?next=/dashboard"
              className="brand-bg inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20"
            >
              Start 7-Day Free Trial <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login?next=/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
          <Link href="/" className="mt-5 inline-block text-xs font-semibold text-slate-500 hover:text-slate-900">
            ← Back to Website
          </Link>
        </div>
      </div>
    );
  }

  const access = auth.customerAccess;
  const liveProducts = state.products.filter(
    (p) => p.status === "live" && (LIVE_PRODUCT_IDS as readonly string[]).includes(p.id)
  );
  const unlockedProducts = liveProducts.filter((p) =>
    auth.isOwner ? true : access.productIds.includes(p.id)
  );
  const lockedProducts = liveProducts.filter((p) => !unlockedProducts.some((u) => u.id === p.id));

  const effectiveAcademyPid = liveProducts.some((p) => p.id === academyPid)
    ? academyPid
    : unlockedProducts[0]?.id || "sales-crm";
  const academyGuide =
    PRODUCT_GUIDES[effectiveAcademyPid] || PRODUCT_GUIDES["sales-crm"];
  const academyEmbed = parseEmbedVideoUrl(
    state.brand.tutorialVideos?.[effectiveAcademyPid] || ""
  );
  const academyCurrentStep = academyGuide.steps[academyStep] || academyGuide.steps[0];
  const progressPct = Math.round((checkedIds.length / CHECKLIST_ITEMS.length) * 100);

  const isTrialActive = access.status === "Trial";
  const isBlocked = access.status === "Suspended" || access.status === "Expired";

  const todayIst = getTodayIst();
  const dismissedIds = Object.entries(dismissedTodayMap)
    .filter(([, date]) => date === todayIst)
    .map(([key]) => key);

  const smartSuggestion = computeDashboardSmartSuggestion({
    businessType: access.businessType,
    teamSize: access.teamSize,
    ownedProductIds: unlockedProducts.map((p) => p.id),
    crmTeamCount: state.team.length,
    botLeadCount: botState.leads.length,
    savedBlueprint,
    products: state.products,
    productUpdates: state.brand.productUpdates || [],
    dismissedIds,
  });

  const handleUnlockTrial = async (productId: string, name: string) => {
    setBusyPid(productId);
    const res = await unlockTrialProduct(productId);
    setBusyPid(null);
    if (res.ok) {
      showToast(`✓ ${name} unlocked inside your 7-Day Free Trial!`);
    } else {
      showToast(res.error || "Could not unlock product.");
    }
  };

  const handleRequestUpgrade = (productId: string, name: string) => {
    requestProductUpgrade(productId);
    setRequestedPids((prev) => Array.from(new Set([...prev, productId])));
    showToast(`✓ Activation request sent for ${name}!`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white">
                {state.brand.brandName.slice(0, 1).toUpperCase()}
              </span>
            </Link>
            <div className="leading-tight">
              <p className="text-sm font-extrabold text-slate-950">{access.businessName}</p>
              <p className="text-[11px] text-slate-500">
                {state.brand.brandName} · Customer Hub
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              suppressHydrationWarning
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                auth.isOwner
                  ? "bg-slate-950 text-white"
                  : access.status === "Active" || access.status === "VIP Free"
                  ? "bg-emerald-50 text-emerald-700"
                  : isTrialActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              <Clock className="h-3 w-3" />
              {auth.isOwner
                ? "Owner Master Mode"
                : isTrialActive
                ? `7-Day Trial · ${access.daysLeft}d left`
                : access.status === "Expired"
                ? "Trial Ended"
                : access.status === "Suspended"
                ? "Account Paused"
                : `${access.status} Plan`}
            </span>

            {auth.isOwner && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" /> Owner Admin
              </Link>
            )}

            <a
              href="#support-hub"
              className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              <LifeBuoy className="h-3.5 w-3.5" /> Report Glitch
            </a>

            <button
              type="button"
              onClick={() => openAiCoach()}
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              <Bot className="h-3.5 w-3.5" /> AI Coach
            </button>

            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.push("/");
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-7 sm:px-6 lg:px-8">
        {toast && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-sm">
            {toast}
          </div>
        )}

        {/* Blocked / Trial Expired Banner */}
        {isBlocked && (
          <div className="rounded-3xl border border-rose-200 bg-gradient-to-r from-rose-50 via-white to-amber-50 p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-[11px] font-bold text-rose-700">
                  <Lock className="h-3.5 w-3.5" />
                  {access.status === "Expired" ? "7-Day Free Trial Ended" : "Account Paused"}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-slate-950">
                  Aapka saara business data 100% safe hai!
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Choose any annual plan (shown as monthly equivalent · GST invoice included) to
                  reactivate instant access to all your data.
                </p>
              </div>
              <Link
                href="/pricing"
                className="brand-bg inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-500/20"
              >
                <CreditCard className="h-4 w-4" /> Upgrade & Reactivate →
              </Link>
            </div>
          </div>
        )}

        {/* Welcome Hero + Self-Onboarding Checklist */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" /> Self-Serve Setup · Zero Call Needed
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Welcome, {access.ownerName.split(" ")[0]}! 👋
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Yahan se aapke saare unlocked softwares, setup videos, 5-step interactive playbooks,
              aur 24×7 AI Onboarding Coach ek hi jagah milenge.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">Unlocked Apps</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-950">
                  {unlockedProducts.length}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">Status</p>
                <p className="mt-1 text-lg font-extrabold text-indigo-600">{access.status}</p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">Time Left</p>
                <p suppressHydrationWarning className="mt-1 text-lg font-extrabold text-slate-950">
                  {auth.isOwner ? "∞" : `${access.daysLeft}d`}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">Setup Done</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-600">{progressPct}%</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
              <Link
                href="/blueprint"
                className="brand-text font-bold hover:underline"
              >
                {savedBlueprint
                  ? "View / Update My AI Business Blueprint →"
                  : "Take Free 60-Sec AI Business Blueprint →"}
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-950">
                Quick Onboarding Checklist
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                {checkedIds.length}/{CHECKLIST_ITEMS.length} Done
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="brand-bg h-full rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-4 space-y-2.5">
              {CHECKLIST_ITEMS.map((item) => {
                const done = checkedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => markChecked(item.id, true)}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      done
                        ? "border-emerald-200 bg-emerald-50/70"
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          done ? "text-emerald-900 line-through" : "text-slate-900"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500">{item.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Your Unlocked Softwares */}
        {smartSuggestion && (
          <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-emerald-50/60 p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">
                  <Sparkles className="h-3 w-3" /> {smartSuggestion.badge}
                </span>
                <h3 className="mt-2 text-base font-extrabold text-slate-950">
                  {smartSuggestion.title}
                </h3>
                <p className="mt-1 text-xs text-slate-700">{smartSuggestion.reason}</p>
                <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                  ✓ {smartSuggestion.benefit}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {smartSuggestion.kind === "upgrade" ? (
                  isTrialActive ? (
                    <button
                      type="button"
                      disabled={busyPid === smartSuggestion.productId}
                      onClick={() => {
                        const targetProd = state.products.find(
                          (p) => p.id === smartSuggestion.productId
                        );
                        handleUnlockTrial(
                          smartSuggestion.productId,
                          targetProd?.name || smartSuggestion.title
                        );
                      }}
                      className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-60"
                    >
                      {busyPid === smartSuggestion.productId ? "Unlocking..." : "Start Free Trial"}{" "}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : requestedPids.includes(smartSuggestion.productId) ? (
                    <Link
                      href="/pricing"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm"
                    >
                      Requested ✓ · View Plans
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const targetProd = state.products.find(
                          (p) => p.id === smartSuggestion.productId
                        );
                        handleRequestUpgrade(
                          smartSuggestion.productId,
                          targetProd?.name || smartSuggestion.title
                        );
                      }}
                      className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm"
                    >
                      Start Free Trial <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )
                ) : (
                  <Link
                    href={smartSuggestion.ctaHref}
                    className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm"
                  >
                    {smartSuggestion.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => dismissSuggestion(smartSuggestion.key)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Not Now
                </button>
              </div>
            </div>
          </section>
        )}

        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-950">
                <Unlock className="h-5 w-5 text-emerald-600" /> Your Unlocked Softwares
              </h2>
              <p className="text-xs text-slate-500">
                Launch any software directly, watch its setup video, or ask AI for button-by-button help.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {unlockedProducts.map((product) => {
              const route = getProductRoute(product.id);
              const hasVideo = Boolean(parseEmbedVideoUrl(state.brand.tutorialVideos?.[product.id]));
              return (
                <div
                  key={product.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="brand-soft-bg brand-text flex h-11 w-11 items-center justify-center rounded-xl">
                      <ProductIcon icon={product.icon} className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      Unlocked ✓
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-extrabold text-slate-950">
                    {product.name}
                  </h3>
                  <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-600">
                    {product.tagline}
                  </p>

                  <div className="mt-4 space-y-2">
                    <Link
                      href={route}
                      onClick={() => markChecked("launch")}
                      className="brand-bg inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm"
                    >
                      Launch Workspace <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          markChecked("video");
                          setGuideModalPid(product.id);
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <PlayCircle className="h-3.5 w-3.5 text-indigo-600" />
                        {hasVideo ? "Watch Video" : "5-Step Guide"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openAiCoach(`Guide me step-by-step on how to use ${product.name}`)
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Bot className="h-3.5 w-3.5" /> Ask AI
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Explore More Softwares */}
        {lockedProducts.length > 0 && (
          <section>
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-950">
              <Lock className="h-5 w-5 text-slate-400" /> Explore More Softwares
            </h2>
            <p className="text-xs text-slate-500">
              {isTrialActive
                ? "Trial active hai — koi bhi extra software 1-click mein apne same 7-Day Free Trial mein try karein!"
                : "Upgrade your subscription anytime to unlock additional modules in the same dashboard."}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {lockedProducts.map((product) => {
                const alreadyRequested = requestedPids.includes(product.id);
                return (
                  <div
                    key={product.id}
                    className="flex flex-col rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                        <ProductIcon icon={product.icon} className="h-5 w-5" />
                      </span>
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        Locked
                      </span>
                    </div>
                    <h3 className="mt-3.5 text-base font-extrabold text-slate-900">
                      {product.name}
                    </h3>
                    <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-600">
                      {product.tagline}
                    </p>

                    <div className="mt-4 space-y-2">
                      {isTrialActive ? (
                        <button
                          type="button"
                          disabled={busyPid === product.id}
                          onClick={() => handleUnlockTrial(product.id, product.name)}
                          className="brand-bg inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                        >
                          {busyPid === product.id ? "Unlocking..." : "+ Try in My 7-Day Trial"}
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            href="/pricing"
                            className="brand-bg inline-flex items-center justify-center rounded-xl px-3 py-2.5 text-[11px] font-bold text-white"
                          >
                            Upgrade Plan
                          </Link>
                          <button
                            type="button"
                            disabled={alreadyRequested}
                            onClick={() => handleRequestUpgrade(product.id, product.name)}
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-[11px] font-bold text-slate-700 disabled:bg-emerald-50 disabled:text-emerald-700"
                          >
                            {alreadyRequested ? "Requested ✓" : "Request Unlock"}
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          markChecked("video");
                          setGuideModalPid(product.id);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                      >
                        <PlayCircle className="h-3.5 w-3.5 text-indigo-600" /> Preview Setup Guide
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Self-Serve Video Academy & Playbooks */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                <PlayCircle className="h-3.5 w-3.5" /> Self-Serve Video Academy
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-slate-950">
                Learn Every Software in 3 Minutes
              </h2>
              <p className="text-xs text-slate-500">
                Watch the setup video (or follow the 5-step interactive playbook) — zero human call required.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                openAiCoach(`Help me set up ${academyGuide.title} step-by-step`)
              }
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              <Bot className="h-4 w-4" /> Ask AI About This Step
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {liveProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setAcademyPid(p.id);
                  setAcademyStep(0);
                  markChecked("video");
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  effectiveAcademyPid === p.id
                    ? "brand-bg text-white shadow-sm"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {p.shortTitle}
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Video or Visual Card */}
            <div className="lg:col-span-6">
              {academyEmbed ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
                  <div className="relative aspect-video w-full">
                    {academyEmbed.kind === "iframe" ? (
                      <iframe
                        src={academyEmbed.src}
                        title={academyGuide.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video src={academyEmbed.src} controls className="h-full w-full object-contain" />
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-[210px] flex-col justify-between rounded-2xl border border-indigo-200 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      <PlayCircle className="h-3 w-3" /> {academyGuide.durationLabel}
                    </span>
                    <h3 className="mt-3 text-xl font-extrabold">{academyGuide.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {academyGuide.summary}
                    </p>
                  </div>
                  <div className="mt-4 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-[11px] font-medium text-amber-200">
                    {academyGuide.proTipHinglish}
                  </div>
                </div>
              )}
            </div>

            {/* Right: 5-Step Interactive Playbook */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-6">
              <div>
                <div className="grid grid-cols-5 gap-1.5">
                  {academyGuide.steps.map((s, idx) => (
                    <button
                      key={s.title}
                      type="button"
                      onClick={() => setAcademyStep(idx)}
                      className={`rounded-lg border py-1.5 text-[10px] font-bold transition ${
                        academyStep === idx
                          ? "brand-bg border-transparent text-white"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      Step {idx + 1}
                    </button>
                  ))}
                </div>
                <h4 className="mt-4 text-base font-extrabold text-slate-950">
                  {academyStep + 1}. {academyCurrentStep.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {academyCurrentStep.action}
                </p>
                <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">
                  ✓ {academyCurrentStep.tip}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setAcademyStep((i) => Math.max(0, i - 1))}
                  disabled={academyStep === 0}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 disabled:opacity-40"
                >
                  ← Prev
                </button>
                <Link
                  href={getProductRoute(effectiveAcademyPid)}
                  onClick={() => markChecked("launch")}
                  className="brand-text text-[11px] font-extrabold hover:underline"
                >
                  Open App & Try Step →
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    setAcademyStep((i) => Math.min(academyGuide.steps.length - 1, i + 1))
                  }
                  disabled={academyStep === academyGuide.steps.length - 1}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 24-HOUR GLITCH FIX GUARANTEE & FEEDBACK HUB */}
        <section
          id="support-hub"
          className="scroll-mt-24 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-indigo-50/50 p-6 shadow-sm"
        >
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" /> 24-Hour Glitch Fix Guarantee
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-slate-950">
                Feedback, Bug Report &amp; Direct Support
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Koi bhi glitch, issue ya improvement idea likhein — hum{" "}
                <strong>24 hours ke andar</strong> fix karke yahin Dashboard + Company Email +
                Company WhatsApp par reply denge!
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Submit Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!tktSubject.trim() || !tktMessage.trim()) return;
                setTktBusy(true);
                const res = await submitSupportTicket({
                  productId: tktProductId,
                  category: tktCategory,
                  subject: tktSubject,
                  message: tktMessage,
                });
                setTktBusy(false);
                setTktSubject("");
                setTktMessage("");
                showToast(
                  `✓ Ticket #${res.ticket.ticketCode} submitted! We will fix & reply within 24 hours.`
                );
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6"
            >
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Software</label>
                  <select
                    value={tktProductId}
                    onChange={(e) => setTktProductId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="general">General / Dashboard</option>
                    {liveProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Type</label>
                  <select
                    value={tktCategory}
                    onChange={(e) => setTktCategory(e.target.value as TicketCategory)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Bug / Glitch">Bug / Glitch</option>
                    <option value="Feature Request">Feature Request</option>
                    <option value="Setup Help">Setup Help</option>
                    <option value="Feedback">General Feedback</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600">Short Title *</label>
                <input
                  required
                  value={tktSubject}
                  onChange={(e) => setTktSubject(e.target.value)}
                  placeholder="e.g. Quote PDF button not opening on mobile"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600">
                  Describe the issue or idea *
                </label>
                <textarea
                  required
                  rows={3}
                  value={tktMessage}
                  onChange={(e) => setTktMessage(e.target.value)}
                  placeholder="Exact screen aur kya error/issue aaya woh likh dijiye..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={tktBusy}
                className="brand-bg inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-60"
              >
                <LifeBuoy className="h-4 w-4" />
                {tktBusy ? "Submitting..." : "Submit Report (24-Hour Fix Guarantee) →"}
              </button>
            </form>

            {/* My Tickets & Official Replies */}
            <div className="space-y-3 lg:col-span-6">
              <h3 className="text-sm font-extrabold text-slate-900">
                My Reported Issues &amp; Official Replies
              </h3>
              {(() => {
                const myEmail = (auth.user?.email || "").toLowerCase();
                const myTickets = (state.tickets || []).filter(
                  (t) => auth.isOwner || t.userEmail.toLowerCase() === myEmail
                );
                if (myTickets.length === 0) {
                  return (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-6 text-center text-xs text-slate-500">
                      Abhi koi glitch ya feedback report nahi kiya hai. Jab bhi koi issue aaye,
                      yahan submit karein — <strong>24 hours fix guarantee!</strong>
                    </div>
                  );
                }
                return myTickets.slice(0, 6).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                          #{t.ticketCode}
                        </span>
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          {t.category}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          t.status === "Fixed in 24h ✓"
                            ? "bg-emerald-100 text-emerald-800"
                            : t.status === "In Progress"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-extrabold text-slate-950">{t.subject}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{t.message}</p>
                    <p suppressHydrationWarning className="mt-1 text-[10px] text-slate-400">
                      Submitted: {formatDateTime(t.createdAt)}
                    </p>
                    {t.ownerReply && (
                      <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                        <p className="text-[10px] font-extrabold uppercase text-emerald-800">
                          Official Team Reply
                        </p>
                        <p className="mt-1 whitespace-pre-line">{t.ownerReply}</p>
                      </div>
                    )}
                  </div>
                ));
              })()}
            </div>
          </div>
        </section>

        {/* Subscription & Account Details */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-extrabold text-slate-950">
                Account & Subscription Details
              </h2>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
                <span>
                  <strong className="text-slate-900">Email:</strong> {auth.user.email}
                </span>
                {access.phone && (
                  <span>
                    <strong className="text-slate-900">WhatsApp:</strong> {access.phone}
                  </span>
                )}
                {access.city && (
                  <span>
                    <strong className="text-slate-900">City:</strong> {access.city}
                  </span>
                )}
                {access.businessType && (
                  <span>
                    <strong className="text-slate-900">Industry:</strong> {access.businessType}
                  </span>
                )}
                <span suppressHydrationWarning>
                  <strong className="text-slate-900">Valid Till:</strong>{" "}
                  {auth.isOwner ? "Lifetime (Owner)" : formatShortDate(access.expiresAt)}
                </span>
              </div>
            </div>
            <Link
              href="/pricing"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              <CreditCard className="h-4 w-4" /> Upgrade to Annual Auto-Pay →
            </Link>
          </div>
        </section>
      </main>

      <ProductGuideModal productId={guideModalPid} onClose={() => setGuideModalPid(null)} />
    </div>
  );
}
