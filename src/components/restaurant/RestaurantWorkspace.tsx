"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Heart,
  MessageCircle,
  Minus,
  Moon,
  Package,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getIstDate, getIstTimeHHMM } from "@/lib/attendance-store";
import {
  calcCartTotals,
  useRestaurantStore,
} from "@/lib/restaurant-store";
import { playScanSound, QrCodeCanvas } from "@/components/qr/QrCodeCanvas";
import type {
  DishTag,
  OrderType,
  PaymentMode,
  RestaurantBill,
} from "@/lib/restaurant-types";

type RestTab =
  | "pos"
  | "kds"
  | "qr"
  | "stock"
  | "loyalty"
  | "closing";

const DISH_TAGS: DishTag[] = [
  "Jain",
  "Less Spicy",
  "Extra Spicy",
  "Half Plate",
  "Extra Cheese",
];

export function RestaurantWorkspace() {
  const { state } = useAppStore();
  const {
    rest,
    addToTableCart,
    updateTableCartQty,
    clearTableCart,
    sendTableKot,
    shiftTable,
    checkoutOrder,
    advanceKotStatus,
    toggleMenuItemAvailability,
    addWaitlist,
    updateWaitlistStatus,
    settleUdhaar,
    logWastage,
    addPettyCash,
    updateStockQty,
    updateSettings,
    resetRestaurantDemo,
  } = useRestaurantStore();

  const [tab, setTab] = useState<RestTab>("pos");
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [digestLang, setDigestLang] = useState<"hinglish" | "english">("hinglish");

  // POS state
  const [activeTableId, setActiveTableId] = useState("T1");
  const [orderType, setOrderType] = useState<OrderType>("Dine-In");
  const [vegOnly, setVegOnly] = useState(false);
  const [menuSearch, setMenuSearch] = useState("");
  const [selectedTags, setSelectedTags] = useState<DishTag[]>([]);
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [discountPct, setDiscountPct] = useState(0);
  const [splitWays, setSplitWays] = useState(1);
  const [payMode, setPayMode] = useState<PaymentMode>("UPI");
  const [shiftTarget, setShiftTarget] = useState("T3");
  const [lastBill, setLastBill] = useState<RestaurantBill | null>(null);

  // QR & Waitlist state
  const [qrTableId, setQrTableId] = useState("T1");
  const [wName, setWName] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wSize, setWSize] = useState("4");

  // Stock & Wastage state
  const [wsItem, setWsItem] = useState("");
  const [wsQty, setWsQty] = useState("");
  const [wsLoss, setWsLoss] = useState("");
  const [wsReason, setWsReason] = useState("");

  // Petty Cash state
  const [pcNote, setPcNote] = useState("");
  const [pcAmt, setPcAmt] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const today = getIstDate(0);
  const activeTable =
    rest.tables.find((t) => t.id === activeTableId) || rest.tables[0];
  const activeKots = rest.kots.filter((k) => k.status !== "Served");
  const lowStockCount = rest.stock.filter((s) => s.qty <= s.minQty).length;
  const totalUdhaar = rest.customers.reduce((s, c) => s + c.udhaarBalance, 0);
  const totalWastage = rest.wastage.reduce((s, w) => s + w.lossAmount, 0);

  const filteredMenu = useMemo(() => {
    return rest.menu.filter((m) => {
      if (vegOnly && !m.veg) return false;
      if (menuSearch.trim()) {
        const q = menuSearch.toLowerCase();
        if (!m.name.toLowerCase().includes(q) && !m.category.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [rest.menu, vegOnly, menuSearch]);

  const upsellItems = useMemo(
    () => rest.menu.filter((m) => m.isUpsell && m.available),
    [rest.menu]
  );

  const totals = calcCartTotals(
    activeTable.cart,
    discountPct,
    rest.settings.gstPercent
  );
  const perPerson = splitWays > 1 ? Math.ceil(totals.total / splitWays) : totals.total;

  // Closing & Galla math
  const totalSales = rest.bills.reduce((s, b) => s + b.total, 0);
  const upiSales = rest.bills
    .filter((b) => b.paymentMode === "UPI")
    .reduce((s, b) => s + b.total, 0);
  const cashSales = rest.bills
    .filter((b) => b.paymentMode === "Cash")
    .reduce((s, b) => s + b.total, 0);
  const cardSales = rest.bills
    .filter((b) => b.paymentMode === "Card")
    .reduce((s, b) => s + b.total, 0);
  const udhaarSales = rest.bills
    .filter((b) => b.paymentMode === "Credit / Udhaar")
    .reduce((s, b) => s + b.total, 0);
  const totalPettyCash = rest.pettyCash.reduce((s, p) => s + p.amount, 0);
  const expectedCashInDrawer = rest.settings.openingCash + cashSales - totalPettyCash;

  const topDishes = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of rest.bills) {
      for (const it of b.items) {
        map.set(it.name, (map.get(it.name) || 0) + it.qty);
      }
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [rest.bills]);

  const closingDigest = useMemo(() => {
    const topText = topDishes.map(([n, q]) => `${n} (${q})`).join(", ") || "—";
    if (digestLang === "hinglish") {
      return `🌙 ${rest.settings.outletName} — Closing Pulse (${today})\n💰 Total Sales: ₹${totalSales.toLocaleString("en-IN")} (${rest.bills.length} bills)\n📲 UPI: ₹${upiSales.toLocaleString("en-IN")} | 💵 Cash: ₹${cashSales.toLocaleString("en-IN")} | 💳 Card: ₹${cardSales.toLocaleString("en-IN")}\n📒 Udhaar Today: ₹${udhaarSales.toLocaleString("en-IN")}\n🔒 Expected Galla Cash: ₹${expectedCashInDrawer.toLocaleString("en-IN")} (Opening ₹${rest.settings.openingCash} − Petty ₹${totalPettyCash})\n♻️ Food Wastage: ₹${totalWastage.toLocaleString("en-IN")}\n🔥 Top Dishes: ${topText}\n🚨 Audit Flags: ${rest.audits.length}`;
    }
    return `${rest.settings.outletName} — 11 PM Closing Report (${today})\n• Total Sales: ₹${totalSales.toLocaleString("en-IN")} (${rest.bills.length} bills)\n• UPI: ₹${upiSales.toLocaleString("en-IN")} | Cash: ₹${cashSales.toLocaleString("en-IN")} | Card: ₹${cardSales.toLocaleString("en-IN")}\n• Credit / Udhaar: ₹${udhaarSales.toLocaleString("en-IN")}\n• Expected Drawer Cash: ₹${expectedCashInDrawer.toLocaleString("en-IN")}\n• Food Wastage Loss: ₹${totalWastage.toLocaleString("en-IN")}\n• Top Sellers: ${topText}\n• Audit Alerts: ${rest.audits.length}`;
  }, [
    digestLang,
    rest.settings.outletName,
    rest.settings.openingCash,
    today,
    totalSales,
    rest.bills.length,
    upiSales,
    cashSales,
    cardSales,
    udhaarSales,
    expectedCashInDrawer,
    totalPettyCash,
    totalWastage,
    topDishes,
    rest.audits.length,
  ]);

  const toggleTag = (tag: DishTag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSettleBill = () => {
    const bill = checkoutOrder({
      tableId: activeTableId,
      orderType,
      customerName: custName,
      customerPhone: custPhone,
      discountPercent: discountPct,
      splitWays,
      paymentMode: payMode,
    });
    if (!bill) {
      showToast("Add items to cart before settling!");
      return;
    }
    setLastBill(bill);
    setCustName("");
    setCustPhone("");
    setDiscountPct(0);
    setSplitWays(1);
    playScanSound("ok");
    showToast(`Bill ${bill.billNumber} settled (₹${bill.total.toLocaleString("en-IN")})!`);
  };

  const surface = dark
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";
  const muted = dark ? "text-slate-400" : "text-slate-500";
  const shellBg = dark ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900";
  const inputCls = dark
    ? "border-slate-700 bg-slate-950 text-white"
    : "border-slate-200 bg-white text-slate-900";

  return (
    <div className={`min-h-screen ${shellBg}`}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-950 px-4 py-3 text-xs font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}

      {/* Top App Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
          dark ? "border-slate-800 bg-slate-950/90" : "border-slate-200 bg-white/90"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Back to Website"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="brand-bg flex h-8 w-8 items-center justify-center rounded-lg text-white">
                <UtensilsCrossed className="h-4 w-4" />
              </span>
              <div className="leading-none">
                <span className="block text-sm font-extrabold">
                  {rest.settings.outletName}
                </span>
                <span className={`text-[10px] font-medium ${muted}`}>
                  {state.brand.brandName} Restaurant POS · 0% Commission QR
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/app" className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 xl:inline-flex">
              CRM ↗
            </Link>
            <Link href="/qr-app" className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 xl:inline-flex">
              QR Pass ↗
            </Link>
            <Link href="/attendance-app" className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:inline-flex">
              Attendance ↗
            </Link>
            <Link href="/hrm-app" className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:inline-flex">
              HRM ↗
            </Link>
            <Link href="/hotel-app" className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:inline-flex">
              Hotel ↗
            </Link>
            <button
              onClick={() => setDark((d) => !d)}
              className={`rounded-lg border p-2 ${
                dark ? "border-slate-700 bg-slate-900 text-amber-400" : "border-slate-200 bg-white text-slate-600"
              }`}
              title="Toggle Theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => {
                resetRestaurantDemo();
                setLastBill(null);
                showToast("Restaurant demo data reset!");
              }}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:text-rose-600 dark:border-slate-700"
              title="Reset Demo Data"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Thumb-Swipeable Tabs */}
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {(
            [
              { id: "pos", label: "POS & Tables", icon: UtensilsCrossed },
              { id: "kds", label: `Kitchen (KDS)${activeKots.length ? ` (${activeKots.length})` : ""}`, icon: ChefHat },
              { id: "qr", label: "QR Menu & Waitlist", icon: QrCode },
              { id: "stock", label: `Stock & Wastage${lowStockCount ? ` (${lowStockCount})` : ""}`, icon: Package },
              { id: "loyalty", label: "Loyalty & Udhaar", icon: Heart },
              { id: "closing", label: "Closing & Galla", icon: Wallet },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === item.id
                  ? "brand-bg text-white shadow-sm"
                  : dark
                  ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {/* TAB 1: POS & TABLES */}
        {tab === "pos" && (
          <div className="space-y-4">
            {/* Last Bill Settled Banner */}
            {lastBill && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-4 text-emerald-950 shadow">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-extrabold">
                      Bill {lastBill.billNumber} Settled — ₹{lastBill.total.toLocaleString("en-IN")} ({lastBill.paymentMode})
                    </p>
                    <p className="text-xs text-emerald-800">
                      {lastBill.customerName} · {lastBill.tableId}
                      {lastBill.splitWays > 1
                        ? ` · Split ${lastBill.splitWays} ways (₹${Math.ceil(lastBill.total / lastBill.splitWays)}/person)`
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/bill/${lastBill.id}`}
                    target="_blank"
                    className="brand-bg inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <Receipt className="h-3.5 w-3.5" /> Open UPI Bill PDF
                  </Link>
                  <button
                    onClick={() => {
                      const billUrl = `${origin || "https://scaleflow-crm-kappa.vercel.app"}/bill/${lastBill.id}`;
                      const msg = `Thank you for dining at *${rest.settings.outletName}*!\nBill: ${lastBill.billNumber} | Total: ₹${lastBill.total}\nView Digital GST Bill & Pay UPI:\n${billUrl}`;
                      const phone = lastBill.customerPhone.replace(/\D/g, "").slice(-10);
                      window.open(
                        `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                        "_blank"
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Bill
                  </button>
                </div>
              </div>
            )}

            {/* Floor Table Grid */}
            <div className={`rounded-2xl border p-4 ${surface}`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Floor Table Map (Tap to Bill)
                </p>
                {activeTable.cart.length > 0 && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <select
                      value={shiftTarget}
                      onChange={(e) => setShiftTarget(e.target.value)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${inputCls}`}
                    >
                      {rest.tables
                        .filter((t) => t.id !== activeTableId)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            Move to {t.id}
                          </option>
                        ))}
                    </select>
                    <button
                      onClick={() => {
                        if (shiftTable(activeTableId, shiftTarget)) {
                          showToast(`Moved ${activeTableId} order → ${shiftTarget}!`);
                          setActiveTableId(shiftTarget);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      <ArrowRightLeft className="h-3 w-3" /> Shift
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {rest.tables.map((t) => {
                  const selected = t.id === activeTableId;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setActiveTableId(t.id);
                        setOrderType("Dine-In");
                      }}
                      className={`rounded-xl border p-2.5 text-center transition ${
                        selected
                          ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200 text-indigo-950"
                          : t.status === "Ready"
                          ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                          : t.status === "Running"
                          ? "border-amber-400 bg-amber-50 text-amber-900"
                          : dark
                          ? "border-slate-700 bg-slate-950 text-slate-200"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <p className="text-sm font-extrabold">{t.id}</p>
                      <p className="text-[10px] font-bold">
                        {t.status === "Free" ? `${t.seats} seats` : t.status}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Menu + Live Cart Split */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Menu Grid */}
              <div className="space-y-3 lg:col-span-7">
                <div className={`rounded-2xl border p-4 ${surface}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[160px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={menuSearch}
                        onChange={(e) => setMenuSearch(e.target.value)}
                        placeholder="Search dishes..."
                        className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs ${inputCls}`}
                      />
                    </div>
                    <button
                      onClick={() => setVegOnly((v) => !v)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                        vegOnly
                          ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      🟢 Veg Only
                    </button>
                  </div>

                  {/* Indian Modifier Chips */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className={`text-[10px] font-bold uppercase ${muted}`}>
                      KOT Tag:
                    </span>
                    {DISH_TAGS.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                          selectedTags.includes(tag)
                            ? "border-amber-500 bg-amber-500 text-white"
                            : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        }`}
                      >
                        {selectedTags.includes(tag) ? "✓ " : "+ "}{tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {filteredMenu.map((item) => (
                    <button
                      key={item.id}
                      disabled={!item.available}
                      onClick={() => {
                        addToTableCart(activeTableId, item, selectedTags);
                        setSelectedTags([]);
                      }}
                      className={`flex flex-col rounded-2xl border p-3.5 text-left transition ${
                        !item.available
                          ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
                          : `${surface} hover:border-indigo-400 hover:shadow-md active:scale-[0.98]`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`inline-block h-3 w-3 rounded-sm border ${
                            item.veg
                              ? "border-emerald-600 bg-emerald-500"
                              : "border-rose-600 bg-rose-500"
                          }`}
                        />
                        {!item.available ? (
                          <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            SOLD OUT
                          </span>
                        ) : item.isUpsell ? (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                            Upsell
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 text-xs font-extrabold leading-snug">{item.name}</p>
                      <p className={`mt-0.5 text-[10px] ${muted}`}>{item.category}</p>
                      <p className="mt-auto pt-2 text-sm font-extrabold text-indigo-600">
                        ₹{item.price}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Bill & Cart Panel */}
              <div className={`h-fit rounded-2xl border p-4 sm:p-5 lg:col-span-5 ${surface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
                  <div>
                    <h2 className="text-base font-extrabold">{activeTable.label} Order</h2>
                    <p className={`text-[11px] ${muted}`}>
                      {activeTable.cart.reduce((s, c) => s + c.qty, 0)} item(s) · GST {rest.settings.gstPercent}%
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold dark:bg-slate-800">
                    {(["Dine-In", "Takeaway", "Direct Delivery"] as OrderType[]).map((ot) => (
                      <button
                        key={ot}
                        onClick={() => setOrderType(ot)}
                        className={`rounded-md px-2 py-1 ${
                          orderType === ot ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                        }`}
                      >
                        {ot === "Direct Delivery" ? "Delivery" : ot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cart Items */}
                <div className="mt-3 max-h-60 space-y-2 overflow-y-auto">
                  {activeTable.cart.length === 0 ? (
                    <p className={`py-6 text-center text-xs ${muted}`}>
                      Tap dishes on the left to add to {activeTable.id}.
                    </p>
                  ) : (
                    activeTable.cart.map((c) => (
                      <div
                        key={c.key}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/60 p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold">{c.name}</p>
                          {c.tags.length > 0 && (
                            <p className="text-[10px] font-bold text-amber-700">
                              🌶 {c.tags.join(", ")}
                            </p>
                          )}
                          <p className={`text-[10px] ${muted}`}>₹{c.price} × {c.qty}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateTableCartQty(activeTableId, c.key, -1)}
                            className="rounded-lg border p-1 hover:bg-slate-100"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center font-extrabold">{c.qty}</span>
                          <button
                            onClick={() => updateTableCartQty(activeTableId, c.key, 1)}
                            className="rounded-lg border p-1 hover:bg-slate-100"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Smart Upsell Strip */}
                {upsellItems.length > 0 && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-amber-800">
                      ⚡ Quick Upsell (+15% Bill Value)
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {upsellItems.map((u) => (
                        <button
                          key={u.id}
                          onClick={() => addToTableCart(activeTableId, u)}
                          className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-slate-900 shadow-sm hover:bg-amber-100"
                        >
                          + {u.name} (₹{u.price})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Customer + Discount + Split + Payment */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Guest Name (opt)" className={`rounded-xl border px-2.5 py-2 ${inputCls}`} />
                  <input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="WhatsApp Phone" className={`rounded-xl border px-2.5 py-2 ${inputCls}`} />
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Discount %</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={discountPct}
                      onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
                      className={`w-full rounded-xl border px-2.5 py-1.5 font-bold ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Split Bill</label>
                    <select
                      value={splitWays}
                      onChange={(e) => setSplitWays(Number(e.target.value))}
                      className={`w-full rounded-xl border px-2.5 py-1.5 font-bold ${inputCls}`}
                    >
                      <option value={1}>Full (1 way)</option>
                      <option value={2}>Split 2 ways</option>
                      <option value={3}>Split 3 ways</option>
                      <option value={4}>Split 4 ways</option>
                    </select>
                  </div>
                </div>

                {/* Payment Mode Chips */}
                <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] font-bold sm:grid-cols-4">
                  {(["UPI", "Cash", "Card", "Credit / Udhaar"] as PaymentMode[]).map((pm) => (
                    <button
                      key={pm}
                      onClick={() => setPayMode(pm)}
                      className={`rounded-lg border px-2 py-1.5 transition ${
                        payMode === pm
                          ? pm === "Credit / Udhaar"
                            ? "border-amber-500 bg-amber-500 text-white"
                            : "brand-bg border-transparent text-white"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      {pm === "Credit / Udhaar" ? "Udhaar" : pm}
                    </button>
                  ))}
                </div>

                {/* Totals */}
                <div className="mt-3 space-y-1 border-t border-slate-200/70 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className={muted}>Subtotal</span>
                    <span className="font-bold">₹{totals.subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  {totals.discountAmount > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Discount ({discountPct}%)</span>
                      <span className="font-bold">− ₹{totals.discountAmount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className={muted}>GST ({rest.settings.gstPercent}%)</span>
                    <span className="font-bold">₹{totals.gstAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex items-baseline justify-between pt-1 text-base font-extrabold">
                    <span>Total Payable</span>
                    <span className="text-emerald-600">₹{totals.total.toLocaleString("en-IN")}</span>
                  </div>
                  {splitWays > 1 && (
                    <p className="text-right text-[11px] font-bold text-indigo-600">
                      ₹{perPerson.toLocaleString("en-IN")} per person ({splitWays} ways)
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      const kot = sendTableKot(activeTableId, orderType);
                      if (!kot) {
                        showToast("Add items before sending KOT!");
                        return;
                      }
                      playScanSound("ok");
                      showToast(`${kot.kotNumber} sent to Kitchen Display (KDS)!`);
                    }}
                    className="rounded-xl bg-amber-500 py-2.5 text-xs font-extrabold text-white hover:bg-amber-600"
                  >
                    <Flame className="mr-1 inline h-3.5 w-3.5" /> Send KOT
                  </button>
                  <button
                    onClick={handleSettleBill}
                    className="brand-bg rounded-xl py-2.5 text-xs font-extrabold text-white"
                  >
                    Settle &amp; Bill ✓
                  </button>
                </div>
                {activeTable.cart.length > 0 && (
                  <button
                    onClick={() => clearTableCart(activeTableId)}
                    className="mt-2 w-full text-[11px] font-semibold text-rose-500 hover:underline"
                  >
                    Clear {activeTable.id} Cart
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ZERO-HARDWARE KITCHEN DISPLAY (KDS) */}
        {tab === "kds" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-extrabold">
                  <ChefHat className="h-5 w-5 text-amber-500" /> Live Kitchen Display (KDS / KOT)
                </h2>
                <p className={`text-xs ${muted}`}>
                  Run on any old tablet or phone — zero ₹15,000 KOT thermal printer required!
                </p>
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                {activeKots.length} active ticket(s)
              </span>
            </div>

            {activeKots.length === 0 ? (
              <div className={`rounded-2xl border p-10 text-center text-sm ${muted} ${surface}`}>
                Kitchen clear! No pending KOT orders right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {activeKots.map((kot) => (
                  <div
                    key={kot.id}
                    className={`flex flex-col rounded-2xl border-2 p-5 ${
                      kot.status === "Ready"
                        ? "border-emerald-500 bg-emerald-50/60 text-slate-900"
                        : kot.status === "Cooking"
                        ? "border-indigo-400 bg-indigo-50/50 text-slate-900"
                        : "border-amber-400 bg-amber-50/70 text-slate-900"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-base font-extrabold">{kot.tableId} · {kot.kotNumber}</p>
                        <p className="text-[11px] font-semibold text-slate-600" suppressHydrationWarning>
                          {kot.source} · {kot.orderType} · <Clock className="inline h-3 w-3" /> {getIstTimeHHMM(kot.createdAt)}
                        </p>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold shadow-sm">
                        {kot.status}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-2 border-y border-black/10 py-3 text-xs">
                      {kot.items.map((it) => (
                        <li key={it.key} className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-extrabold">
                              {it.qty}× {it.name}
                            </p>
                            {it.tags.length > 0 && (
                              <span className="mt-0.5 inline-block rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                ⚠ {it.tags.join(", ")}
                              </span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>

                    {kot.customerNote && (
                      <p className="mt-2 rounded-lg bg-white/80 p-2 text-[11px] font-bold text-rose-700">
                        Note: {kot.customerNote}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      {kot.status === "New" && (
                        <button
                          onClick={() => {
                            advanceKotStatus(kot.id, "Cooking");
                            showToast(`${kot.kotNumber} started cooking!`);
                          }}
                          className="brand-bg w-full rounded-xl py-2.5 text-xs font-extrabold text-white"
                        >
                          🔥 Start Cooking
                        </button>
                      )}
                      {kot.status === "Cooking" && (
                        <button
                          onClick={() => {
                            advanceKotStatus(kot.id, "Ready");
                            playScanSound("ok");
                            showToast(`${kot.kotNumber} marked READY!`);
                          }}
                          className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                        >
                          ✅ Mark Ready to Serve
                        </button>
                      )}
                      {kot.status === "Ready" && (
                        <button
                          onClick={() => {
                            advanceKotStatus(kot.id, "Served");
                            showToast(`${kot.kotNumber} served & cleared!`);
                          }}
                          className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-white"
                        >
                          Mark Served ✓
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: QR MENU, SOLD OUT TOGGLE & WEEKEND WAITLIST */}
        {tab === "qr" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Table QR Standee + Sold Out Toggles */}
            <div className="space-y-6 lg:col-span-7">
              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h2 className="text-lg font-extrabold">
                  Zero-Commission QR Menu Standee
                </h2>
                <p className={`text-xs ${muted}`}>
                  Place on tables or Zomato/Swiggy delivery bags to turn aggregator buyers into direct 0% commission customers!
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <QrCodeCanvas
                    value={`${origin || "https://scaleflow-crm-kappa.vercel.app"}/menu/${qrTableId}`}
                    size={160}
                    downloadName={`qr-menu-${qrTableId}`}
                  />
                  <div className="flex-1 space-y-2.5 min-w-[200px] text-xs">
                    <select
                      value={qrTableId}
                      onChange={(e) => setQrTableId(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2 font-bold ${inputCls}`}
                    >
                      {rest.tables.map((t) => (
                        <option key={t.id} value={t.id}>Table QR: {t.label}</option>
                      ))}
                      <option value="delivery">Delivery Bag Flyer QR (0% Commission)</option>
                    </select>
                    <Link
                      href={`/menu/${qrTableId}`}
                      target="_blank"
                      className="brand-bg inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 font-bold text-white"
                    >
                      Open Live Customer Menu <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] font-semibold text-emerald-900">
                      Bag Flyer Tip: &ldquo;Love our food? Scan for 15% OFF Direct Order — zero Zomato/Swiggy fees!&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              {/* 1-Tap Sold Out Toggle */}
              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h3 className="text-base font-extrabold">
                  1-Tap &ldquo;Sold Out&rdquo; Live Menu Toggle
                </h3>
                <p className={`text-xs ${muted}`}>
                  Changes sync instantly to both POS billing &amp; Customer QR Menu.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {rest.menu.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 px-3 py-2 text-xs"
                    >
                      <span className={`font-bold ${!item.available ? "line-through opacity-50" : ""}`}>
                        {item.name}
                      </span>
                      <button
                        onClick={() => {
                          toggleMenuItemAvailability(item.id);
                          showToast(
                            `${item.name} marked ${item.available ? "SOLD OUT" : "Available"}!`
                          );
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          item.available
                            ? "bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700"
                            : "bg-rose-600 text-white"
                        }`}
                      >
                        {item.available ? "Available" : "Sold Out"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Weekend Waitlist */}
            <div className={`h-fit rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${surface}`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Users className="h-5 w-5 text-indigo-600" /> Weekend Table Waitlist
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!wName.trim()) return;
                  addWaitlist({
                    guestName: wName.trim(),
                    phone: wPhone.trim(),
                    partySize: Math.max(1, Number(wSize) || 2),
                  });
                  setWName("");
                  setWPhone("");
                  showToast("Guest added to waitlist!");
                }}
                className="mt-3 grid grid-cols-2 gap-2 text-xs"
              >
                <input required value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Guest Name *" className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={wPhone} onChange={(e) => setWPhone(e.target.value)} placeholder="WhatsApp Phone" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input type="number" min={1} value={wSize} onChange={(e) => setWSize(e.target.value)} placeholder="Party Size" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <button type="submit" className="brand-bg col-span-2 rounded-xl py-2.5 font-bold text-white">
                  + Add to Waitlist
                </button>
              </form>

              <div className="mt-4 space-y-2.5">
                {rest.waitlist.map((w) => (
                  <div key={w.id} className="rounded-xl border border-slate-200/70 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">{w.guestName} ({w.partySize} guests)</p>
                        <p className={muted}>{w.phone || "No phone"}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          w.status === "Seated"
                            ? "bg-emerald-50 text-emerald-700"
                            : w.status === "Notified"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {w.status}
                      </span>
                    </div>
                    {w.status !== "Seated" && (
                      <div className="mt-2 flex gap-2">
                        <button
                          onClick={() => {
                            updateWaitlistStatus(w.id, "Notified");
                            const msg = `Namaste ${w.guestName} ji! *${rest.settings.outletName}* mein aapki table (${w.partySize} guests) ready hai — please reception par aa jaiye!`;
                            const phone = w.phone.replace(/\D/g, "").slice(-10);
                            window.open(
                              `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                              "_blank"
                            );
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-[10px] font-bold text-white"
                        >
                          <MessageCircle className="h-3 w-3" /> Table Ready!
                        </button>
                        <button
                          onClick={() => {
                            updateWaitlistStatus(w.id, "Seated");
                            showToast(`${w.guestName} marked Seated!`);
                          }}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-[10px] font-bold text-white"
                        >
                          Seated ✓
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STOCK & FOOD WASTAGE */}
        {tab === "stock" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold">Raw Inventory Alerts</h2>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                  {lowStockCount} low stock
                </span>
              </div>
              <div className="mt-4 space-y-2.5">
                {rest.stock.map((s) => {
                  const low = s.qty <= s.minQty;
                  return (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-xs ${
                        low ? "border-rose-300 bg-rose-50/70 text-slate-900" : "border-slate-200/70"
                      }`}
                    >
                      <div>
                        <p className="font-bold">
                          {s.name}{" "}
                          {low && (
                            <span className="ml-1 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                              LOW
                            </span>
                          )}
                        </p>
                        <p className={muted}>
                          Min: {s.minQty} {s.unit} · ₹{s.costPerUnit}/{s.unit}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateStockQty(s.id, -1)}
                          className="rounded-lg border bg-white p-1.5 text-slate-800"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-12 text-center font-extrabold">
                          {s.qty} {s.unit}
                        </span>
                        <button
                          onClick={() => updateStockQty(s.id, 1)}
                          className="rounded-lg border bg-white p-1.5 text-slate-800"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold">Daily Food Wastage Log</h2>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                  ₹{totalWastage.toLocaleString("en-IN")} lost
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!wsItem.trim()) return;
                  logWastage({
                    itemName: wsItem.trim(),
                    qtyText: wsQty.trim() || "1 batch",
                    lossAmount: Math.max(0, Number(wsLoss) || 0),
                    reason: wsReason.trim() || "Kitchen wastage",
                  });
                  setWsItem("");
                  setWsQty("");
                  setWsLoss("");
                  setWsReason("");
                  showToast("Wastage logged in closing profit pulse!");
                }}
                className="mt-4 grid grid-cols-2 gap-2 text-xs"
              >
                <input required value={wsItem} onChange={(e) => setWsItem(e.target.value)} placeholder="Item Name *" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={wsQty} onChange={(e) => setWsQty(e.target.value)} placeholder="Qty (e.g. 1.5 kg)" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input required type="number" min={1} value={wsLoss} onChange={(e) => setWsLoss(e.target.value)} placeholder="Loss Value (₹) *" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={wsReason} onChange={(e) => setWsReason(e.target.value)} placeholder="Reason..." className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <button type="submit" className="col-span-2 rounded-xl bg-rose-600 py-2.5 font-bold text-white hover:bg-rose-700">
                  + Log Wastage Loss
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {rest.wastage.map((w) => (
                  <div key={w.id} className="rounded-xl border border-slate-200/70 p-3 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{w.itemName} ({w.qtyText})</span>
                      <span className="text-rose-600">− ₹{w.lossAmount}</span>
                    </div>
                    <p className={`mt-0.5 text-[11px] ${muted}`}>{w.reason} · {w.date}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: LOYALTY CRM & UDHAAR KHATA */}
        {tab === "loyalty" && (
          <div className="space-y-4">
            <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-5 ${surface}`}>
              <div>
                <p className={`text-xs font-bold uppercase ${muted}`}>
                  Total Pending Udhaar / Credit Tab
                </p>
                <p className="mt-1 text-3xl font-extrabold text-amber-600">
                  ₹{totalUdhaar.toLocaleString("en-IN")}
                </p>
              </div>
              <p className="max-w-sm text-xs text-slate-500">
                Turn regular office/family diners into repeat 0% commission customers with 1-click WhatsApp win-backs &amp; UPI reminders!
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {rest.customers.map((c) => (
                <div key={c.id} className={`flex flex-col rounded-2xl border p-5 ${surface}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold">{c.name}</h3>
                      <p className={`text-xs ${muted}`}>{c.phone || "No phone"} · {c.visits} visits</p>
                    </div>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      ₹{c.totalSpend.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {c.udhaarBalance > 0 && (
                    <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                      <span className="font-extrabold text-rose-700">
                        📒 Udhaar: ₹{c.udhaarBalance.toLocaleString("en-IN")}
                      </span>
                      <button
                        onClick={() => {
                          settleUdhaar(c.id);
                          showToast(`Settled ₹${c.udhaarBalance} Udhaar for ${c.name}!`);
                        }}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        Mark Paid ✓
                      </button>
                    </div>
                  )}

                  <div className="mt-auto flex gap-2 pt-4">
                    <button
                      onClick={() => {
                        const msg =
                          c.udhaarBalance > 0
                            ? `Namaste ${c.name} ji! *${rest.settings.outletName}* ka ₹${c.udhaarBalance} pending balance UPI (${rest.settings.upiId}) par clear kar dijiye. Thank you!`
                            : `Namaste ${c.name} ji! *${rest.settings.outletName}* ki taraf se 15% OFF direct order offer sirf aapke liye! Scan/Order: ${origin || "https://scaleflow-crm-kappa.vercel.app"}/menu/delivery`;
                        const phone = c.phone.replace(/\D/g, "").slice(-10);
                        window.open(
                          `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                          "_blank"
                        );
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {c.udhaarBalance > 0 ? "Send UPI Reminder" : "Send 15% Offer"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: CLOSING GALLA MATCH, AUDIT ALERTS & SETTINGS */}
        {tab === "closing" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              {/* Anti-Theft Cash Drawer / Galla Match */}
              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h2 className="text-lg font-extrabold">
                  🔒 Cash Drawer &ldquo;Galla Match&rdquo; (Anti-Theft)
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                  <div className="rounded-xl border border-slate-200/70 p-3">
                    <p className={muted}>Opening Cash</p>
                    <p className="mt-1 text-base font-extrabold">₹{rest.settings.openingCash.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-slate-900">
                    <p className="text-emerald-700 font-semibold">+ Cash Sales</p>
                    <p className="mt-1 text-base font-extrabold">₹{cashSales.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-slate-900">
                    <p className="text-rose-700 font-semibold">− Petty Cash</p>
                    <p className="mt-1 text-base font-extrabold">₹{totalPettyCash.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="rounded-xl border-2 border-indigo-500 bg-indigo-50 p-3 text-indigo-950">
                    <p className="font-bold">Expected in Galla</p>
                    <p className="mt-1 text-lg font-extrabold">₹{expectedCashInDrawer.toLocaleString("en-IN")}</p>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amt = Math.max(1, Number(pcAmt) || 0);
                    if (!pcNote.trim() || !amt) return;
                    addPettyCash(pcNote.trim(), amt);
                    setPcNote("");
                    setPcAmt("");
                    showToast("Petty cash expense deducted from galla!");
                  }}
                  className="mt-4 flex flex-wrap gap-2 text-xs"
                >
                  <input required value={pcNote} onChange={(e) => setPcNote(e.target.value)} placeholder="Petty cash note (e.g. Doodh / Ice)" className={`flex-1 min-w-[160px] rounded-xl border px-3 py-2 ${inputCls}`} />
                  <input required type="number" min={1} value={pcAmt} onChange={(e) => setPcAmt(e.target.value)} placeholder="₹ Amt" className={`w-28 rounded-xl border px-3 py-2 ${inputCls}`} />
                  <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white">
                    − Deduct
                  </button>
                </form>
              </div>

              {/* Anti-Theft Audit Alerts */}
              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h3 className="flex items-center gap-1.5 text-base font-extrabold">
                  <AlertTriangle className="h-4 w-4 text-amber-500" /> Audit Alerts (Discounts / Udhaar / Sold Out)
                </h3>
                <div className="mt-3 space-y-2 text-xs">
                  {rest.audits.slice(0, 6).map((a) => (
                    <div key={a.id} className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-slate-900">
                      <span className="font-bold text-amber-800">{a.kind}:</span> {a.text}
                    </div>
                  ))}
                </div>
              </div>

              {/* Outlet Settings */}
              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h3 className="text-base font-extrabold">Outlet &amp; Dynamic UPI Settings</h3>
                <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <input
                    value={rest.settings.outletName}
                    onChange={(e) => updateSettings({ outletName: e.target.value })}
                    placeholder="Outlet Name"
                    className={`rounded-xl border px-3 py-2 font-semibold ${inputCls}`}
                  />
                  <input
                    value={rest.settings.upiId}
                    onChange={(e) => updateSettings({ upiId: e.target.value })}
                    placeholder="UPI ID (e.g. mycafe@upi)"
                    className={`rounded-xl border px-3 py-2 font-mono ${inputCls}`}
                  />
                  <input
                    type="number"
                    value={rest.settings.openingCash}
                    onChange={(e) => updateSettings({ openingCash: Number(e.target.value) || 0 })}
                    placeholder="Opening Cash ₹"
                    className={`rounded-xl border px-3 py-2 ${inputCls}`}
                  />
                  <input
                    value={rest.settings.googleReviewUrl}
                    onChange={(e) => updateSettings({ googleReviewUrl: e.target.value })}
                    placeholder="Google Review Link"
                    className={`rounded-xl border px-3 py-2 ${inputCls}`}
                  />
                </div>
              </div>
            </div>

            {/* 11 PM Closing Digest */}
            <div className={`h-fit rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${surface}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold">11 PM Closing Profit Pulse</h2>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold">
                  <button
                    onClick={() => setDigestLang("hinglish")}
                    className={`rounded-md px-2 py-1 ${
                      digestLang === "hinglish" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                    }`}
                  >
                    Hinglish
                  </button>
                  <button
                    onClick={() => setDigestLang("english")}
                    className={`rounded-md px-2 py-1 ${
                      digestLang === "english" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>
              <pre
                className="mt-3 whitespace-pre-wrap rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 font-sans text-xs leading-relaxed text-slate-900"
                suppressHydrationWarning
              >
                {closingDigest}
              </pre>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(closingDigest);
                    showToast("Closing digest copied!");
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
                <button
                  onClick={() => {
                    window.open(
                      `https://wa.me/?text=${encodeURIComponent(closingDigest)}`,
                      "_blank"
                    );
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
