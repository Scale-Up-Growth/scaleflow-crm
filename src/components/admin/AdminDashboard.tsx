"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Boxes,
  Download,
  ExternalLink,
  Inbox,
  LifeBuoy,
  Lock,
  Mail,
  MessageCircle,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { ACCENT_THEMES } from "@/lib/defaults";
import { OWNER_EMAIL } from "@/lib/supabase";
import { formatDateTime, formatINR, formatShortDate } from "@/lib/helpers";
import type {
  AccentColorKey,
  CustomerAccount,
  InboundEnquiry,
  ProductStatus,
  TicketStatus,
} from "@/lib/types";

type AdminTab =
  | "overview"
  | "brand"
  | "products"
  | "pricing"
  | "customers"
  | "enquiries"
  | "support"
  | "blog";

export function AdminDashboard() {
  const {
    state,
    auth,
    signIn,
    signUp,
    signOut,
    refreshCloud,
    updateBrand,
    updateProductStatus,
    updatePlan,
    addCoupon,
    toggleCoupon,
    deleteCoupon,
    addCustomer,
    updateCustomer,
    updateEnquiryStatus,
    saveBlogPost,
    deleteBlogPost,
    replySupportTicket,
    resetDemoData,
  } = useAppStore();

  const [authMode, setAuthMode] = useState<"signin" | "setup">("signin");
  const [ownerEmail, setOwnerEmail] = useState(OWNER_EMAIL);
  const [ownerPassword, setOwnerPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMsg, setAuthMsg] = useState("");
  const [authErr, setAuthErr] = useState("");
  const [tab, setTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState<string | null>(null);

  // Coupon form
  const [cpnCode, setCpnCode] = useState("");
  const [cpnProductId, setCpnProductId] = useState("all");
  const [cpnType, setCpnType] = useState<"percent" | "flat">("percent");
  const [cpnVal, setCpnVal] = useState(15);
  const [cpnExp, setCpnExp] = useState("2027-06-30");

  // Pricing tab selected product
  const [pricingProductId, setPricingProductId] = useState("sales-crm");

  // Manual customer form
  const [custOpen, setCustOpen] = useState(false);
  const [custOwner, setCustOwner] = useState("");
  const [custBiz, setCustBiz] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custCity, setCustCity] = useState("");
  const [custPlan, setCustPlan] = useState("growth");
  const [custProductIds, setCustProductIds] = useState<string[]>(["sales-crm"]);
  const [custStatus, setCustStatus] = useState<CustomerAccount["status"]>("Active");
  const [custAmt, setCustAmt] = useState(24999);
  const [editingCustProductsId, setEditingCustProductsId] = useState<string | null>(null);

  // Blog form
  const [blogTitle, setBlogTitle] = useState("");
  const [blogCat, setBlogCat] = useState("Sales CRM");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogBody, setBlogBody] = useState("");

  // Live Feature Update Broadcaster (syncs to AI Bots, Blueprint & Setup Guides)
  const [updProductId, setUpdProductId] = useState("sales-crm");
  const [updTitle, setUpdTitle] = useState("");
  const [updDetail, setUpdDetail] = useState("");

  // Support & Glitch Ticket reply drafts
  const [tktReplyDrafts, setTktReplyDrafts] = useState<Record<string, string>>({});
  const [tktStatusDrafts, setTktStatusDrafts] = useState<Record<string, TicketStatus>>({});
  const [tktLinks, setTktLinks] = useState<Record<string, { wa: string; mail: string }>>({});
  const [tktBusyId, setTktBusyId] = useState<string | null>(null);

  // Enquiry filter
  const [enqFilter, setEnqFilter] = useState<string>("All");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  if (!auth.isOwner) {
    return (
      <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-950">Owner Super Admin</h1>
          <p className="mt-1.5 text-xs text-slate-500">
            Strictly locked to owner account: <strong className="text-slate-900">{OWNER_EMAIL}</strong>
          </p>

          {auth.user && !auth.isOwner ? (
            <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5">
              <p className="text-sm font-bold text-rose-800">Access Denied</p>
              <p className="mt-1 text-xs text-rose-700">
                You are signed in as <strong>{auth.user.email}</strong>. Only{" "}
                <strong>{OWNER_EMAIL}</strong> can open the Owner Control Panel.
              </p>
              <button
                onClick={() => signOut()}
                className="mt-4 rounded-xl bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white"
              >
                Sign Out & Switch Account
              </button>
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthErr("");
                    setAuthMsg("");
                  }}
                  className={`rounded-lg py-2 ${
                    authMode === "signin" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"
                  }`}
                >
                  Owner Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("setup");
                    setAuthErr("");
                    setAuthMsg("");
                  }}
                  className={`rounded-lg py-2 ${
                    authMode === "setup" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"
                  }`}
                >
                  First-Time Setup
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAuthErr("");
                  setAuthMsg("");
                  setAuthBusy(true);
                  if (ownerEmail.trim().toLowerCase() !== OWNER_EMAIL) {
                    setAuthBusy(false);
                    setAuthErr(`Only ${OWNER_EMAIL} is authorized as Owner.`);
                    return;
                  }
                  if (authMode === "signin") {
                    const res = await signIn(ownerEmail, ownerPassword);
                    setAuthBusy(false);
                    if (!res.ok) setAuthErr(res.error || "Sign in failed.");
                  } else {
                    const res = await signUp({
                      email: ownerEmail,
                      password: ownerPassword,
                      name: "Platform Owner",
                      businessName: state.brand.legalEntity,
                      phone: state.brand.supportPhone,
                    });
                    setAuthBusy(false);
                    if (!res.ok) {
                      setAuthErr(res.error || "Setup failed.");
                    } else if (res.needsEmailConfirm) {
                      setAuthMsg(
                        "Verification email sent to scaleupgrowthofficial@gmail.com! Click the link inside your email, then come back and Sign In."
                      );
                    }
                  }
                }}
                className="mt-5 space-y-3 text-left"
              >
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Owner Email</label>
                  <input
                    type="email"
                    required
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">
                    {authMode === "setup" ? "Create Strong Password (min 6 chars)" : "Owner Password"}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                {authErr && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {authErr}
                  </p>
                )}
                {authMsg && (
                  <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                    {authMsg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authBusy}
                  className="brand-bg w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {authBusy
                    ? "Please wait..."
                    : authMode === "setup"
                    ? "Create Owner Password"
                    : "Sign In to Admin Panel"}
                </button>
              </form>
            </>
          )}

          <Link href="/" className="mt-5 inline-block text-xs font-semibold text-slate-500 hover:text-slate-900">
            ← Back to Website
          </Link>
        </div>
      </div>
    );
  }

  const totalRevenue = state.customers.reduce((s, c) => s + c.amountPaid, 0);
  const activePaid = state.customers.filter((c) => c.status === "Active").length;
  const activeTrials = state.customers.filter((c) => c.status === "Trial").length;
  const renewalsSoon = state.customers.filter((c) => {
    const days = (new Date(c.expiresAt).getTime() - Date.now()) / 86400000;
    return days >= 0 && days <= 10;
  });

  const exportEnquiriesCsv = () => {
    const header = "Type,Product,Name,Business,Phone,Email,City,Status,Message";
    const rows = state.enquiries.map(
      (e) =>
        `"${e.type}","${e.product}","${e.name}","${e.businessName}","${e.phone}","${e.email}","${e.city}","${e.status}","${e.message.replace(/"/g, "'")}"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "enquiries-and-waitlist.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Enquiries CSV exported!");
  };

  const filteredEnquiries =
    enqFilter === "All"
      ? state.enquiries
      : state.enquiries.filter((e) => e.type === enqFilter);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-950 px-4 py-3 text-xs font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="rounded-lg p-1.5 hover:bg-slate-100" title="Back to Website">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-white">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div className="leading-none">
                <span className="block text-sm font-extrabold">
                  {state.brand.brandName} · Owner Control Panel
                </span>
                <span className="text-[10px] font-medium text-slate-500">
                  Legal Entity: {state.brand.legalEntity}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden rounded-full px-2.5 py-1 text-[10px] font-bold sm:inline-flex ${
                auth.cloudStatus === "connected"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {auth.cloudStatus === "connected" ? "● Cloud Live" : "⚠ Run schema.sql"}
            </span>
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              View Live Site <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/app"
              className="brand-bg rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
            >
              Open CRM
            </Link>
            <button
              onClick={() => signOut()}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Sign Out
            </button>
            <button
              onClick={() => {
                resetDemoData();
                showToast("Demo data reset to defaults.");
              }}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              title="Reset Demo Data"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 7 Tabs */}
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {(
            [
              { id: "overview", label: "Sales Overview", icon: BarChart3 },
              { id: "brand", label: "Brand & Site", icon: Palette },
              { id: "products", label: "Products On/Off", icon: Boxes },
              { id: "pricing", label: "Pricing & Coupons", icon: Tag },
              { id: "customers", label: "Customers", icon: Users },
              { id: "enquiries", label: `Leads & Waitlist (${state.enquiries.length})`, icon: Inbox },
              {
                id: "support",
                label: `Support & Glitches (${(state.tickets || []).filter((t) => t.status !== "Fixed in 24h ✓").length})`,
                icon: LifeBuoy,
              },
              { id: "blog", label: "SEO Blog", icon: BookOpen },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-slate-950 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {auth.cloudStatus === "setup_needed" && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <div>
              <p className="font-bold">One-Time Database Setup Required (Takes 30 seconds)</p>
              <p className="mt-0.5">
                Copy <code>D:\ScaleCRM-SaaS\supabase\schema.sql</code>, paste it into Supabase SQL Editor, and click Run — then refresh.
              </p>
            </div>
            <div className="flex gap-2">
              <a
                href="https://supabase.com/dashboard/project/jldvzwgjmqfqgrmhhkzr/sql/new"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-amber-900 px-3 py-2 font-bold text-white"
              >
                Open SQL Editor ↗
              </a>
              <button
                onClick={() => refreshCloud()}
                className="rounded-lg border border-amber-400 bg-white px-3 py-2 font-bold"
              >
                Re-check
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Total Revenue</p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-700 sm:text-3xl">
                  {formatINR(totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Pre-GST recorded sales</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Paid Customers</p>
                <p className="mt-2 text-2xl font-extrabold text-slate-950 sm:text-3xl">
                  {activePaid}
                </p>
                <p className="mt-1 text-xs text-slate-500">Active subscriptions</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Active Trials</p>
                <p className="mt-2 text-2xl font-extrabold text-indigo-600 sm:text-3xl">
                  {activeTrials}
                </p>
                <p className="mt-1 text-xs text-slate-500">Convert before expiry</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Demos & Waitlist</p>
                <p className="mt-2 text-2xl font-extrabold text-amber-600 sm:text-3xl">
                  {state.enquiries.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {state.enquiries.filter((e) => e.status === "New").length} need follow-up
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold">Renewals Due Soon (Next 10 Days)</h2>
                <div className="mt-4 space-y-2.5">
                  {renewalsSoon.length > 0 ? (
                    renewalsSoon.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{c.businessName}</p>
                          <p className="text-slate-600">
                            {c.ownerName} · Expires {formatShortDate(c.expiresAt)}
                          </p>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-1 font-bold text-amber-800">
                          {c.status}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No urgent renewals right now.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold">Waitlist Demand (What To Build Next)</h2>
                <div className="mt-4 space-y-2.5">
                  {state.products
                    .filter((p) => p.status !== "live")
                    .map((p) => {
                      const count = state.enquiries.filter((e) => e.product === p.name).length;
                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                        >
                          <span className="font-semibold text-slate-900">{p.name}</span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-indigo-700 shadow-sm">
                            {count} interested
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BRAND & SITE SETTINGS */}
        {tab === "brand" && (
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-xl font-extrabold">Instant Rebrand & Website Settings</h2>
            <p className="mt-1 text-xs text-slate-500">
              Change your brand name, theme color, announcement bar, or contact info here — the entire website, CRM, and footer update immediately!
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">Brand Name (Public)</label>
                <input
                  value={state.brand.brandName}
                  onChange={(e) => updateBrand({ brandName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Legal / GST Firm Name (Invoices & Policies)
                </label>
                <input
                  value={state.brand.legalEntity}
                  onChange={(e) => updateBrand({ legalEntity: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700">Tagline</label>
                <input
                  value={state.brand.tagline}
                  onChange={(e) => updateBrand({ tagline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Support Phone</label>
                <input
                  value={state.brand.supportPhone}
                  onChange={(e) => updateBrand({ supportPhone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">
                  WhatsApp Number (91XXXXXXXXXX)
                </label>
                <input
                  value={state.brand.whatsappNumber}
                  onChange={(e) => updateBrand({ whatsappNumber: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Support Email</label>
                <input
                  value={state.brand.supportEmail}
                  onChange={(e) => updateBrand({ supportEmail: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Office Address</label>
                <input
                  value={state.brand.address}
                  onChange={(e) => updateBrand({ address: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="text-xs font-bold text-slate-700">Primary Theme Color</label>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(Object.keys(ACCENT_THEMES) as AccentColorKey[]).map((key) => {
                  const t = ACCENT_THEMES[key];
                  const active = state.brand.accentColor === key;
                  return (
                    <button
                      key={key}
                      onClick={() => {
                        updateBrand({ accentColor: key });
                        showToast(`Theme switched to ${t.label}!`);
                      }}
                      className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${
                        active ? "border-slate-950 bg-slate-50 ring-2 ring-slate-900/10" : "border-slate-200"
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full"
                        style={{ backgroundColor: t.brand }}
                      />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <label className="flex items-center justify-between text-sm font-bold">
                <span>Top Announcement Bar</span>
                <input
                  type="checkbox"
                  checked={state.brand.announcementEnabled}
                  onChange={(e) => updateBrand({ announcementEnabled: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <input
                value={state.brand.announcementText}
                onChange={(e) => updateBrand({ announcementText: e.target.value })}
                placeholder="Banner text..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <input
                value={state.brand.announcementCta}
                onChange={(e) => updateBrand({ announcementCta: e.target.value })}
                placeholder="Button label..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>

            <p className="mt-4 text-xs font-semibold text-emerald-700">
              ✓ Changes auto-save instantly across the entire site.
            </p>
          </div>
        )}

        {/* TAB 3: PRODUCTS ON/OFF */}
        {tab === "products" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-extrabold">Product Suite Visibility Switch</h2>
            <p className="mt-1 text-xs text-slate-500">
              Switch any product between Live Now, Early Access, Coming Soon, or Hidden without editing code.
            </p>

            <div className="mt-6 divide-y divide-slate-100">
              {state.products.map((p) => (
                <div key={p.id} className="space-y-2.5 py-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">/{p.slug} — {p.tagline}</p>
                    </div>
                    <select
                      value={p.status}
                      onChange={(e) => {
                        updateProductStatus(p.id, e.target.value as ProductStatus);
                        showToast(`${p.shortTitle} updated to ${e.target.value}!`);
                      }}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
                    >
                      <option value="live">🟢 Live Now</option>
                      <option value="early_access">🟡 Early Access (Waitlist)</option>
                      <option value="coming_soon">⚪ Coming Soon</option>
                      <option value="hidden">🚫 Hidden from Site</option>
                    </select>
                  </div>
                  {p.status === "live" && (
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                      <label className="shrink-0 text-[11px] font-semibold text-slate-500">
                        Setup Video URL (YouTube / Loom / MP4):
                      </label>
                      <input
                        value={state.brand.tutorialVideos?.[p.id] || ""}
                        onChange={(e) =>
                          updateBrand({
                            tutorialVideos: {
                              ...(state.brand.tutorialVideos || {}),
                              [p.id]: e.target.value,
                            },
                          })
                        }
                        placeholder="https://youtube.com/watch?v=... or https://loom.com/share/..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Live Feature / Improvement Broadcaster */}
            <div className="mt-8 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5">
              <h3 className="text-base font-extrabold text-slate-950">
                ✨ Announce Live Feature / Improvement
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Yahan koi bhi naya feature ya improvement add karo — automatically{" "}
                <strong>AI Guide Chatbot, AI Business Blueprint, Setup Guides &amp; Customer Dashboard</strong>{" "}
                mein sync ho jayega!
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!updTitle.trim() || !updDetail.trim()) return;
                  const next = [
                    {
                      id: `upd-${Date.now().toString(36)}`,
                      productId: updProductId,
                      title: updTitle.trim(),
                      detail: updDetail.trim(),
                      createdAt: new Date().toISOString(),
                    },
                    ...(state.brand.productUpdates || []),
                  ];
                  updateBrand({ productUpdates: next });
                  setUpdTitle("");
                  setUpdDetail("");
                  showToast("✓ Synced across AI Guide, Blueprint & Setup Guides!");
                }}
                className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
              >
                <select
                  value={updProductId}
                  onChange={(e) => setUpdProductId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold sm:col-span-3"
                >
                  {state.products
                    .filter((pr) => pr.status === "live")
                    .map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.shortTitle}
                      </option>
                    ))}
                </select>
                <input
                  value={updTitle}
                  onChange={(e) => setUpdTitle(e.target.value)}
                  placeholder="Feature Title (e.g. Meta Ads 2-Way CAPI)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-4"
                />
                <input
                  value={updDetail}
                  onChange={(e) => setUpdDetail(e.target.value)}
                  placeholder="Short benefit for customer..."
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-5"
                />
                <button
                  type="submit"
                  className="brand-bg rounded-xl px-4 py-2 text-xs font-bold text-white sm:col-span-12"
                >
                  + Sync Improvement to AI Bots, Blueprint &amp; Guides
                </button>
              </form>

              {(state.brand.productUpdates || []).length > 0 && (
                <div className="mt-4 space-y-2">
                  {(state.brand.productUpdates || []).map((u) => {
                    const pName =
                      state.products.find((x) => x.id === u.productId)?.shortTitle || u.productId;
                    return (
                      <div
                        key={u.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-indigo-100 bg-white px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            {pName}
                          </span>{" "}
                          <strong className="text-slate-900">{u.title}:</strong>{" "}
                          <span className="text-slate-600">{u.detail}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateBrand({
                              productUpdates: (state.brand.productUpdates || []).filter(
                                (x) => x.id !== u.id
                              ),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PRICING & COUPONS */}
        {tab === "pricing" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-extrabold">Per-Product Live Pricing (INR)</h2>
              <p className="mt-1 text-xs text-slate-500">
                Select any software below to customize its own Starter, Growth, and Scale prices.
              </p>

              {/* Product Selector Tabs */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {state.products.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => setPricingProductId(prod.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                      pricingProductId === prod.id
                        ? "brand-bg border-transparent text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {prod.shortTitle}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-4">
                {state.plans
                  .filter((pl) => (pl.productId || "sales-crm") === pricingProductId)
                  .map((pl) => (
                    <div key={pl.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-slate-900">{pl.name}</p>
                        <span className="text-[10px] font-semibold uppercase text-slate-400">
                          {pl.annualOnly ? "Annual Only" : "Monthly + Annual"}
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="text-slate-500">Annual Price (₹)</label>
                          <input
                            type="number"
                            value={pl.annualPrice}
                            onChange={(e) =>
                              updatePlan(pl.id, { annualPrice: Number(e.target.value) || 0 })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-bold"
                          />
                        </div>
                        {!pl.annualOnly && (
                          <div>
                            <label className="text-slate-500">Monthly Price (₹)</label>
                            <input
                              type="number"
                              value={pl.monthlyPrice}
                              onChange={(e) =>
                                updatePlan(pl.id, { monthlyPrice: Number(e.target.value) || 0 })
                              }
                              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-bold"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
              <p className="mt-3 text-[11px] font-semibold text-emerald-700">
                ✓ Price changes save to cloud immediately & reflect on /pricing and product pages.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-extrabold">Discount Coupons Manager</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!cpnCode.trim()) return;
                  addCoupon({
                    code: cpnCode.trim().toUpperCase(),
                    productId: cpnProductId,
                    type: cpnType,
                    value: Number(cpnVal) || 0,
                    active: true,
                    expiryDate: cpnExp,
                    description: "Custom admin coupon",
                  });
                  setCpnCode("");
                  showToast("Coupon created & active on /pricing!");
                }}
                className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-4 text-xs"
              >
                <input
                  required
                  value={cpnCode}
                  onChange={(e) => setCpnCode(e.target.value)}
                  placeholder="CODE (e.g. DIWALI25)"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-bold uppercase"
                />
                <select
                  value={cpnType}
                  onChange={(e) => setCpnType(e.target.value as "percent" | "flat")}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="percent">% Percent Off</option>
                  <option value="flat">₹ Flat Off</option>
                </select>
                <select
                  value={cpnProductId}
                  onChange={(e) => setCpnProductId(e.target.value)}
                  className="col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="all">Applies To: All Products</option>
                  {state.products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      Applies To: {prod.name} Only
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={cpnVal}
                  onChange={(e) => setCpnVal(Number(e.target.value))}
                  placeholder="Value"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-bold"
                />
                <input
                  type="date"
                  value={cpnExp}
                  onChange={(e) => setCpnExp(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
                <button
                  type="submit"
                  className="brand-bg col-span-2 rounded-lg py-2.5 font-semibold text-white"
                >
                  + Create Active Coupon
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {state.coupons.map((c) => {
                  const scopeLabel =
                    !c.productId || c.productId === "all"
                      ? "All Products"
                      : state.products.find((p) => p.id === c.productId)?.shortTitle || c.productId;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-mono font-extrabold text-slate-900">{c.code}</span>
                        <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          {scopeLabel}
                        </span>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {c.type === "percent" ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`} · exp{" "}
                          {c.expiryDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleCoupon(c.id)}
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            c.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {c.active ? "Active" : "Paused"}
                        </button>
                        <button
                          onClick={() => deleteCoupon(c.id)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: CUSTOMERS */}
        {tab === "customers" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold">
                Customers & Subscriptions ({state.customers.length})
              </h2>
              <button
                onClick={() => setCustOpen((v) => !v)}
                className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" /> Add / Gift Customer
              </button>
            </div>

            {custOpen && (() => {
              const calcTotal = (ids: string[], tier: string) => {
                const matchName =
                  tier === "starter" ? "Starter" : tier === "scale" ? "Scale" : "Growth AI";
                return ids.reduce((sum, pid) => {
                  const found = state.plans.find(
                    (pl) => (pl.productId || "sales-crm") === pid && pl.name === matchName
                  );
                  return sum + (found?.annualPrice || 0);
                }, 0);
              };
              const toggleProd = (pid: string) => {
                const next = custProductIds.includes(pid)
                  ? custProductIds.filter((x) => x !== pid)
                  : [...custProductIds, pid];
                const safe = next.length > 0 ? next : [pid];
                setCustProductIds(safe);
                setCustAmt(calcTotal(safe, custPlan));
              };
              return (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addCustomer({
                      ownerName: custOwner.trim(),
                      businessName: custBiz.trim(),
                      phone: custPhone.trim(),
                      email: "",
                      city: custCity.trim(),
                      gstin: "",
                      planId: custPlan,
                      productIds: custProductIds,
                      billingCycle: "annual",
                      amountPaid: custStatus === "Active" ? Number(custAmt) : 0,
                      status: custStatus,
                      usersCount: 1,
                      joinedAt: new Date().toISOString(),
                      expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
                    });
                    setCustOpen(false);
                    setCustOwner("");
                    setCustBiz("");
                    setCustPhone("");
                    setCustCity("");
                    showToast("Customer & assigned products saved!");
                  }}
                  className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 text-xs"
                >
                  <div>
                    <p className="mb-1.5 font-bold text-slate-800">
                      Select Product(s) Purchased or Gifted:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {state.products.map((prod) => {
                        const checked = custProductIds.includes(prod.id);
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => toggleProd(prod.id)}
                            className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                              checked
                                ? "brand-bg border-transparent text-white"
                                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {checked ? "✓ " : "+ "}
                            {prod.shortTitle}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <input required value={custOwner} onChange={(e) => setCustOwner(e.target.value)} placeholder="Owner Name" className="rounded-lg border bg-white px-3 py-2" />
                    <input required value={custBiz} onChange={(e) => setCustBiz(e.target.value)} placeholder="Business Name" className="rounded-lg border bg-white px-3 py-2" />
                    <input required value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="Phone" className="rounded-lg border bg-white px-3 py-2" />
                    <input value={custCity} onChange={(e) => setCustCity(e.target.value)} placeholder="City" className="rounded-lg border bg-white px-3 py-2" />
                    <select
                      value={custPlan}
                      onChange={(e) => {
                        setCustPlan(e.target.value);
                        setCustAmt(calcTotal(custProductIds, e.target.value));
                      }}
                      className="rounded-lg border bg-white px-3 py-2"
                    >
                      <option value="starter">Starter Tier</option>
                      <option value="growth">Growth AI Tier</option>
                      <option value="scale">Scale Tier</option>
                    </select>
                    <select
                      value={custStatus}
                      onChange={(e) => setCustStatus(e.target.value as CustomerAccount["status"])}
                      className="rounded-lg border bg-white px-3 py-2"
                    >
                      <option value="Active">Active (Paid)</option>
                      <option value="Trial">Free Trial</option>
                      <option value="VIP Free">VIP Free (Gift / Agency)</option>
                    </select>
                    <input
                      type="number"
                      value={custAmt}
                      onChange={(e) => setCustAmt(Number(e.target.value))}
                      placeholder="Amount ₹"
                      className="rounded-lg border bg-white px-3 py-2 font-bold"
                    />
                    <button type="submit" className="brand-bg rounded-lg py-2 font-bold text-white">
                      Save Customer
                    </button>
                  </div>
                </form>
              );
            })()}

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full min-w-[860px] text-left text-xs">
                <thead className="border-b border-slate-100 uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Business / Owner</th>
                    <th className="px-4 py-3">Products</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Paid ₹</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expires</th>
                    <th className="px-4 py-3">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.customers.map((c) => {
                    const assigned = c.productIds && c.productIds.length > 0 ? c.productIds : ["sales-crm"];
                    const isEditing = editingCustProductsId === c.id;
                    return (
                      <tr key={c.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{c.businessName}</p>
                          <p className="text-[10px] text-slate-500">
                            {c.ownerName} · {c.city || "India"} · {c.usersCount} staff
                          </p>
                          {(c.email || c.phone) && (
                            <p className="text-[10px] font-medium text-indigo-600">
                              {c.email}{c.email && c.phone ? " · " : ""}{c.phone}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {assigned.map((pid) => {
                              const p = state.products.find((pr) => pr.id === pid);
                              return (
                                <span
                                  key={pid}
                                  className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700"
                                >
                                  {p?.shortTitle || pid}
                                </span>
                              );
                            })}
                          </div>
                          {isEditing && (
                            <div className="mt-2 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-2">
                              {state.products.map((prod) => {
                                const has = assigned.includes(prod.id);
                                return (
                                  <button
                                    key={prod.id}
                                    type="button"
                                    onClick={() => {
                                      const next = has
                                        ? assigned.filter((x) => x !== prod.id)
                                        : [...assigned, prod.id];
                                      if (next.length > 0) {
                                        updateCustomer(c.id, { productIds: next });
                                      }
                                    }}
                                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                      has ? "brand-bg text-white" : "border bg-white text-slate-600"
                                    }`}
                                  >
                                    {has ? "✓ " : "+ "}
                                    {prod.shortTitle}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold uppercase">{c.planId}</td>
                        <td className="px-4 py-3 font-bold text-emerald-700">
                          {formatINR(c.amountPaid)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              c.status === "Active"
                                ? "bg-emerald-50 text-emerald-700"
                                : c.status === "Trial"
                                ? "bg-indigo-50 text-indigo-700"
                                : c.status === "VIP Free"
                                ? "bg-violet-50 text-violet-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">{formatShortDate(c.expiresAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() =>
                                setEditingCustProductsId(isEditing ? null : c.id)
                              }
                              className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 font-semibold text-indigo-700"
                            >
                              {isEditing ? "Done" : "Products"}
                            </button>
                            <button
                              onClick={() => {
                                const next = new Date(
                                  Math.max(Date.now(), new Date(c.expiresAt).getTime()) + 7 * 86400000
                                ).toISOString();
                                updateCustomer(c.id, { expiresAt: next });
                                showToast(`Extended ${c.businessName} by +7 days!`);
                              }}
                              className="rounded-md border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50"
                            >
                              +7d Trial
                            </button>
                            {c.status !== "Active" && (
                              <button
                                onClick={() => {
                                  const next = new Date(Date.now() + 365 * 86400000).toISOString();
                                  updateCustomer(c.id, { status: "Active", expiresAt: next });
                                  showToast(`Activated ${c.businessName} (Paid · 1 Yr)!`);
                                }}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 font-semibold text-emerald-700"
                              >
                                Activate Paid
                              </button>
                            )}
                            <button
                              onClick={() => {
                                updateCustomer(c.id, {
                                  status: c.status === "Suspended" ? "Active" : "Suspended",
                                });
                              }}
                              className="rounded-md border border-slate-200 px-2 py-1 font-semibold hover:bg-rose-50"
                            >
                              {c.status === "Suspended" ? "Reactivate" : "Suspend"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: LEADS, DEMOS & WAITLIST */}
        {tab === "enquiries" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5">
                {["All", "Demo", "Waitlist", "Contact"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setEnqFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      enqFilter === f ? "bg-slate-950 text-white" : "border bg-white text-slate-700"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                onClick={exportEnquiriesCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>

            <div className="space-y-3">
              {filteredEnquiries.map((e) => (
                <div
                  key={e.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        {e.type}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{e.name}</span>
                      <span className="text-xs text-slate-500">
                        {e.businessName} {e.city ? `· ${e.city}` : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-700">
                      Product: {e.product} · Phone: {e.phone}
                    </p>
                    {e.message && <p className="mt-1 text-xs text-slate-500">{e.message}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={e.status}
                      onChange={(ev) =>
                        updateEnquiryStatus(e.id, ev.target.value as InboundEnquiry["status"])
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold"
                    >
                      <option>New</option>
                      <option>Demo Done</option>
                      <option>Paid</option>
                    </select>
                    <a
                      href={`https://wa.me/91${e.phone.replace(/\D/g, "").slice(-10)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* TAB 7: SEO BLOG MANAGER */}
        {tab === "blog" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!blogTitle.trim()) return;
                const slug = blogTitle
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/(^-|-$)/g, "");
                saveBlogPost({
                  slug,
                  title: blogTitle.trim(),
                  excerpt: blogExcerpt.trim() || blogBody.slice(0, 140),
                  category: blogCat,
                  publishedAt: new Date().toISOString().slice(0, 10),
                  readTime: "4 min read",
                  published: true,
                  content: blogBody.split(/\n+/).filter((ln) => ln.trim()),
                });
                setBlogTitle("");
                setBlogExcerpt("");
                setBlogBody("");
                showToast("SEO Blog post published on /blog!");
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5"
            >
              <h2 className="text-lg font-extrabold">Publish New SEO Guide</h2>
              <input
                required
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                placeholder="Article Title (with target keyword)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                value={blogCat}
                onChange={(e) => setBlogCat(e.target.value)}
                placeholder="Category (e.g. Real Estate CRM)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                value={blogExcerpt}
                onChange={(e) => setBlogExcerpt(e.target.value)}
                placeholder="Short Meta Description / Excerpt"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <textarea
                required
                rows={5}
                value={blogBody}
                onChange={(e) => setBlogBody(e.target.value)}
                placeholder="Write paragraphs separated by blank lines..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <button type="submit" className="brand-bg w-full rounded-xl py-3 text-sm font-semibold text-white">
                Publish Article
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <h2 className="text-lg font-extrabold">Published Articles ({state.blogPosts.length})</h2>
              {state.blogPosts.map((post) => (
                <div
                  key={post.slug}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-indigo-600">
                      {post.category} · {post.publishedAt}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">{post.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{post.excerpt}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/blog/${post.slug}`}
                      target="_blank"
                      className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                    >
                      View
                    </Link>
                    <button
                      onClick={() => deleteBlogPost(post.slug)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* TAB 8: SUPPORT & 24-HOUR GLITCH FIXES */}
        {tab === "support" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <h2 className="text-lg font-extrabold text-emerald-950">
                24-Hour Glitch Fix &amp; Customer Feedback Queue
              </h2>
              <p className="mt-0.5 text-xs text-emerald-900">
                Reply saved here shows instantly on the customer&apos;s Dashboard AND triggers
                official Company Email + WhatsApp updates (auto when API keys are set, or 1-click
                buttons below!).
              </p>
            </div>

            {(state.tickets || []).length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                All clear! No glitch reports or feedback tickets yet.
              </div>
            ) : (
              <div className="space-y-4">
                {(state.tickets || []).map((t) => {
                  const statusVal = tktStatusDrafts[t.id] || t.status;
                  const replyVal = tktReplyDrafts[t.id] ?? t.ownerReply ?? "";
                  const pName =
                    state.products.find((p) => p.id === t.productId)?.shortTitle || t.productId;
                  const waFallback = `https://wa.me/${
                    t.phone.replace(/\D/g, "").length === 10
                      ? `91${t.phone.replace(/\D/g, "")}`
                      : t.phone.replace(/\D/g, "") || state.brand.whatsappNumber.replace(/\D/g, "")
                  }?text=${encodeURIComponent(
                    `Namaste ${t.ownerName} ji,\n\nUpdate on Ticket #${t.ticketCode} (${t.subject}):\nStatus: ${statusVal}\n\n${replyVal}\n\n— ${state.brand.brandName} Support`
                  )}`;
                  const mailFallback = `mailto:${encodeURIComponent(t.userEmail)}?subject=${encodeURIComponent(
                    `[${t.ticketCode}] ${statusVal} — ${state.brand.brandName}`
                  )}&body=${encodeURIComponent(
                    `Namaste ${t.ownerName},\n\nStatus: ${statusVal}\n\nReply:\n${replyVal}\n\n— ${state.brand.brandName} Support`
                  )}`;
                  const links = tktLinks[t.id] || { wa: waFallback, mail: mailFallback };

                  return (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-slate-950 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                              #{t.ticketCode}
                            </span>
                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                              {t.category} · {pName}
                            </span>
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
                            {t.notifiedEmail && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                Email Auto-Sent ✓
                              </span>
                            )}
                            {t.notifiedWhatsapp && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                WA Auto-Sent ✓
                              </span>
                            )}
                          </div>
                          <h3 className="mt-2 text-base font-extrabold text-slate-950">
                            {t.subject}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-700">{t.message}</p>
                          <p suppressHydrationWarning className="mt-1.5 text-[11px] text-slate-500">
                            <strong className="text-slate-800">{t.ownerName}</strong>{" "}
                            {t.businessName ? `(${t.businessName})` : ""} · {t.userEmail}
                            {t.phone ? ` · ${t.phone}` : ""} · {formatDateTime(t.createdAt)}
                          </p>
                        </div>

                        <select
                          value={statusVal}
                          onChange={(e) =>
                            setTktStatusDrafts((prev) => ({
                              ...prev,
                              [t.id]: e.target.value as TicketStatus,
                            }))
                          }
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
                        >
                          <option value="Open">🔴 Open</option>
                          <option value="In Progress">🟡 In Progress</option>
                          <option value="Fixed in 24h ✓">🟢 Fixed in 24h ✓</option>
                        </select>
                      </div>

                      <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                        <textarea
                          rows={2}
                          value={replyVal}
                          onChange={(e) =>
                            setTktReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                          placeholder="Write official reply for the customer (shown on Dashboard + sent via Email/WhatsApp)..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={tktBusyId === t.id || !replyVal.trim()}
                            onClick={async () => {
                              setTktBusyId(t.id);
                              const res = await replySupportTicket(t.id, {
                                status: statusVal,
                                ownerReply: replyVal,
                              });
                              setTktBusyId(null);
                              if (res.waClickLink || res.mailtoLink) {
                                setTktLinks((prev) => ({
                                  ...prev,
                                  [t.id]: {
                                    wa: res.waClickLink || waFallback,
                                    mail: res.mailtoLink || mailFallback,
                                  },
                                }));
                              }
                              const autoInfo = [
                                res.emailSent ? "Email Auto-Sent ✓" : "Email Ready (1-Click)",
                                res.whatsappSent ? "WA Auto-Sent ✓" : "WA Ready (1-Click)",
                              ].join(" · ");
                              showToast(`Reply saved for #${t.ticketCode}! ${autoInfo}`);
                            }}
                            className="brand-bg rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                          >
                            {tktBusyId === t.id
                              ? "Saving & Sending..."
                              : "Save Reply + Auto Email & WhatsApp →"}
                          </button>

                          <a
                            href={links.wa}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> Company WhatsApp
                          </a>
                          <a
                            href={links.mail}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                          >
                            <Mail className="h-3.5 w-3.5" /> Company Email
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
