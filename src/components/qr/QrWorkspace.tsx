"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import jsQR from "jsqr";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Camera,
  CameraOff,
  CheckCircle2,
  Copy,
  ExternalLink,
  IndianRupee,
  LayoutDashboard,
  MessageCircle,
  Moon,
  Plus,
  QrCode,
  RotateCcw,
  ScanLine,
  Star,
  Sun,
  Ticket,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { type ScanOptions, useQrStore } from "@/lib/qr-store";
import { formatDateTime } from "@/lib/helpers";
import type { PassTier, QrEventType, ScanOutcome } from "@/lib/qr-types";
import { playScanSound, QrCodeCanvas } from "./QrCodeCanvas";

type QrTab = "overview" | "passes" | "scanner" | "hotel" | "hub";

export function QrWorkspace() {
  const { state } = useAppStore();
  const {
    qr,
    createEvent,
    setActiveEventId,
    createPass,
    bulkCreatePasses,
    deletePass,
    settlePassPayment,
    scanPassCode,
    addHotelBooking,
    updateHotelBooking,
    resolveHotelRequest,
    addVisitor,
    markVisitorExit,
    updateReviewConfig,
    resetQrDemo,
  } = useQrStore();

  const [tab, setTab] = useState<QrTab>("overview");
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  // Event modal
  const [evtOpen, setEvtOpen] = useState(false);
  const [evtName, setEvtName] = useState("");
  const [evtType, setEvtType] = useState<QrEventType>("Party / Event");
  const [evtDate, setEvtDate] = useState(new Date().toISOString().slice(0, 10));
  const [evtVenue, setEvtVenue] = useState("");
  const [evtCap, setEvtCap] = useState(200);

  // Single & bulk pass forms
  const [gName, setGName] = useState("");
  const [gPhone, setGPhone] = useState("");
  const [gTier, setGTier] = useState<PassTier>("VIP");
  const [gCount, setGCount] = useState(2);
  const [gNote, setGNote] = useState("");
  const [gPayStatus, setGPayStatus] = useState<"Paid" | "Unsettled">("Paid");
  const [gTotal, setGTotal] = useState("");
  const [gAdvance, setGAdvance] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState(
    "Aarav Joshi, 9811001122, VIP, 2, 5000, 2000\nSneha Kapoor, 9822002233, Couple, 2\nRohit Jain, 9833003344, Family, 4, 8000, 3000"
  );

  // Scanner state
  const [scanMode, setScanMode] = useState<"checkin" | "checkout">("checkin");
  const [manualCode, setManualCode] = useState("");
  const [lastOutcome, setLastOutcome] = useState<ScanOutcome | null>(null);
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState("");
  const resultRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDecodedRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });

  // Hotel form
  const [hName, setHName] = useState("");
  const [hPhone, setHPhone] = useState("");
  const [hRoom, setHRoom] = useState("205");
  const [hIn, setHIn] = useState(new Date().toISOString().slice(0, 10));
  const [hOut, setHOut] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [hIdType, setHIdType] = useState<"Aadhaar" | "Passport" | "Driving License">("Aadhaar");
  const [hId4, setHId4] = useState("");
  const [standeeRoom, setStandeeRoom] = useState("204");

  // Visitor & Custom QR
  const [vName, setVName] = useState("");
  const [vPhone, setVPhone] = useState("");
  const [vComp, setVComp] = useState("");
  const [vPurpose, setVPurpose] = useState("Client Meeting");
  const [vHost, setVHost] = useState("Owner");
  const [customUrl, setCustomUrl] = useState("https://wa.me/919876543210");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Stop camera on unmount or tab change
  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  };

  useEffect(() => {
    if (tab !== "scanner") stopCamera();
    return () => stopCamera();
  }, [tab]);

  const handleScanResult = (code: string, options?: ScanOptions) => {
    const out = scanPassCode(code, scanMode, options);
    setLastOutcome(out);
    playScanSound(
      out.result === "duplicate" || out.result === "invalid" || out.result === "payment_pending"
        ? "alert"
        : "ok"
    );
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 30);
  };

  const startCamera = async () => {
    setCamError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamActive(true);

      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const found = jsQR(imgData.data, imgData.width, imgData.height);
            if (found && found.data) {
              const now = Date.now();
              if (
                found.data !== lastDecodedRef.current.code ||
                now - lastDecodedRef.current.at > 3000
              ) {
                lastDecodedRef.current = { code: found.data, at: now };
                handleScanResult(found.data);
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCamError("Camera permission denied or unavailable. Use manual code / test buttons below.");
    }
  };

  const activeEvent = qr.events.find((e) => e.id === qr.activeEventId) || qr.events[0];
  const eventPasses = qr.passes.filter((p) => p.eventId === activeEvent?.id);
  const checkedInCount = eventPasses
    .filter((p) => p.status === "Checked In")
    .reduce((s, p) => s + p.guestsCount, 0);
  const totalGuestsExpected = eventPasses.reduce((s, p) => s + p.guestsCount, 0);
  const vipArrived = eventPasses.filter((p) => p.tier === "VIP" && p.status === "Checked In").length;
  const hotelInHouse = qr.hotelBookings.filter((b) => b.status === "Checked In").length;
  const unsettledPasses = eventPasses.filter(
    (p) =>
      p.paymentStatus === "Unsettled" &&
      Math.max(0, (p.totalAmount || 0) - (p.advancePaid || 0)) > 0
  );
  const pendingBalanceTotal = unsettledPasses.reduce(
    (s, p) => s + Math.max(0, (p.totalAmount || 0) - (p.advancePaid || 0)),
    0
  );
  const formTotalNum = Math.max(0, Number(gTotal) || 0);
  const formAdvanceNum = Math.max(0, Number(gAdvance) || 0);
  const formPendingNum = Math.max(0, formTotalNum - formAdvanceNum);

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
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="brand-bg flex h-8 w-8 items-center justify-center rounded-lg text-white">
                <QrCode className="h-4 w-4" />
              </span>
              <div className="leading-none">
                <span className="block text-sm font-extrabold">
                  {state.brand.brandName} · QR Check-In
                </span>
                <span className={`text-[10px] font-medium ${muted}`}>
                  Party Passes · Hotel Check-In/Out · Visitor & Review QR
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className={`hidden rounded-lg border px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Sales CRM ↗
            </Link>
            <Link
              href="/attendance-app"
              className={`hidden rounded-lg border px-3 py-1.5 text-xs font-semibold md:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Attendance ↗
            </Link>
            <Link
              href="/hrm-app"
              className={`hidden rounded-lg border px-3 py-1.5 text-xs font-semibold lg:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              HRM &amp; Tasks ↗
            </Link>
            <Link
              href="/restaurant-app"
              className={`hidden rounded-lg border px-3 py-1.5 text-xs font-semibold xl:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Restaurant ↗
            </Link>
            <Link
              href="/hotel-app"
              className={`hidden rounded-lg border px-3 py-1.5 text-xs font-semibold xl:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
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
                resetQrDemo();
                showToast("QR demo data reset!");
              }}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:text-rose-600 dark:border-slate-700"
              title="Reset Demo Data"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {(
            [
              { id: "overview", label: "Overview", icon: LayoutDashboard },
              { id: "passes", label: `Party & Event Passes (${eventPasses.length})`, icon: Ticket },
              { id: "scanner", label: "Door Scanner", icon: ScanLine },
              { id: "hotel", label: `Hotel Check-In/Out (${hotelInHouse})`, icon: Building2 },
              { id: "hub", label: "Visitors & Review QR", icon: Star },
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
        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Event Passes</p>
                <p className="mt-2 text-2xl font-extrabold">{eventPasses.length}</p>
                <p className={`mt-1 text-xs ${muted}`}>{totalGuestsExpected} expected guests</p>
              </div>
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Live Inside</p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-600">{checkedInCount}</p>
                <p className={`mt-1 text-xs ${muted}`}>of {activeEvent?.capacity || 250} capacity</p>
              </div>
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>VIPs Arrived</p>
                <p className="mt-2 text-2xl font-extrabold text-indigo-600">{vipArrived}</p>
                <p className={`mt-1 text-xs ${muted}`}>Instant VIP alerts</p>
              </div>
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Pending Balance</p>
                <p className="mt-2 text-2xl font-extrabold text-amber-600">
                  ₹{pendingBalanceTotal.toLocaleString("en-IN")}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>
                  {unsettledPasses.length} unsettled pass(es)
                </p>
              </div>
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Hotel In-House</p>
                <p className="mt-2 text-2xl font-extrabold">{hotelInHouse}</p>
                <p className={`mt-1 text-xs ${muted}`}>Rooms occupied</p>
              </div>
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Google 5★ Sends</p>
                <p className="mt-2 text-2xl font-extrabold text-amber-500">
                  {qr.reviewConfig.positiveRedirects}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>
                  {qr.reviewConfig.privateFeedbacks.length} private alerts
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Event Selector */}
              <div className={`rounded-2xl border p-6 lg:col-span-2 ${surface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold">Active Events & Venues</h2>
                  <button
                    onClick={() => setEvtOpen((o) => !o)}
                    className="brand-bg inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> New Event / Venue
                  </button>
                </div>

                {evtOpen && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      createEvent({
                        name: evtName.trim(),
                        type: evtType,
                        date: evtDate,
                        venue: evtVenue.trim(),
                        capacity: Number(evtCap) || 100,
                      });
                      setEvtOpen(false);
                      setEvtName("");
                      setEvtVenue("");
                      showToast("New event created!");
                    }}
                    className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-xs sm:grid-cols-3"
                  >
                    <input required value={evtName} onChange={(e) => setEvtName(e.target.value)} placeholder="Event / Party Name *" className="col-span-2 rounded-lg border bg-white px-3 py-2 text-slate-900" />
                    <select value={evtType} onChange={(e) => setEvtType(e.target.value as QrEventType)} className="rounded-lg border bg-white px-3 py-2 text-slate-900">
                      <option>Party / Event</option>
                      <option>Wedding</option>
                      <option>Workshop</option>
                      <option>Hotel / Resort</option>
                      <option>Office / Venue</option>
                    </select>
                    <input type="date" value={evtDate} onChange={(e) => setEvtDate(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-slate-900" />
                    <input value={evtVenue} onChange={(e) => setEvtVenue(e.target.value)} placeholder="Venue" className="rounded-lg border bg-white px-3 py-2 text-slate-900" />
                    <input type="number" value={evtCap} onChange={(e) => setEvtCap(Number(e.target.value))} placeholder="Capacity" className="rounded-lg border bg-white px-3 py-2 text-slate-900" />
                    <button type="submit" className="brand-bg col-span-2 rounded-lg py-2 font-bold text-white sm:col-span-3">
                      Create Event
                    </button>
                  </form>
                )}

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {qr.events.map((ev) => {
                    const selected = ev.id === activeEvent?.id;
                    const count = qr.passes.filter((p) => p.eventId === ev.id).length;
                    return (
                      <button
                        key={ev.id}
                        onClick={() => {
                          setActiveEventId(ev.id);
                          showToast(`Switched to ${ev.name}`);
                        }}
                        className={`rounded-2xl border p-4 text-left transition ${
                          selected
                            ? "border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-200 dark:bg-indigo-950/30"
                            : "border-slate-200/60 hover:border-indigo-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {ev.type}
                          </span>
                          <span className="text-[11px] font-bold text-indigo-600">
                            {count} passes
                          </span>
                        </div>
                        <p className="mt-2 text-base font-bold">{ev.name}</p>
                        <p className={`mt-1 text-xs ${muted}`}>
                          {ev.date} · {ev.venue} · Cap {ev.capacity}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Scan Activity Feed */}
              <div className={`rounded-2xl border p-6 ${surface}`}>
                <h2 className="text-lg font-extrabold">Live Gate Activity</h2>
                <div className="mt-4 space-y-2.5">
                  {qr.scanLogs.slice(0, 6).map((log) => (
                    <div
                      key={log.id}
                      className={`rounded-xl border p-3 text-xs ${
                        log.result === "duplicate" || log.result === "invalid"
                          ? "border-rose-200 bg-rose-50 text-rose-900"
                          : log.result === "payment_pending"
                          ? "border-amber-300 bg-amber-50 text-amber-950"
                          : "border-emerald-200 bg-emerald-50 text-emerald-900"
                      }`}
                    >
                      <p className="font-bold">
                        {log.result === "duplicate"
                          ? "🚨 Duplicate Blocked"
                          : log.result === "invalid"
                          ? "❌ Invalid QR"
                          : log.result === "payment_pending"
                          ? "💰 Payment Pending"
                          : log.result === "checked_out"
                          ? "👋 Checked Out"
                          : "✅ Verified Entry"}{" "}
                        — {log.guestName}
                      </p>
                      <p className="mt-0.5 text-[11px] opacity-85">{log.message}</p>
                      <p className="mt-1 text-[10px] opacity-70" suppressHydrationWarning>
                        {formatDateTime(log.at)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PARTY & EVENT QR PASSES */}
        {tab === "passes" && (
          <div className="space-y-6">
            <div className={`rounded-2xl border p-6 ${surface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold">
                    Generate QR Pass — {activeEvent?.name}
                  </h2>
                  <p className={`text-xs ${muted}`}>
                    Every pass gets a unique anti-duplicate code + live public ticket link.
                  </p>
                </div>
                <button
                  onClick={() => setBulkOpen((b) => !b)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700"
                >
                  <Users className="h-3.5 w-3.5" /> {bulkOpen ? "Hide Bulk" : "Bulk Generate"}
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!gName.trim() || !activeEvent) return;
                  if (gPayStatus === "Unsettled" && formTotalNum <= 0) {
                    showToast("Please enter Total Amount for an unsettled pass!");
                    return;
                  }
                  const effectiveStatus =
                    gPayStatus === "Unsettled" && formPendingNum > 0 ? "Unsettled" : "Paid";
                  createPass({
                    eventId: activeEvent.id,
                    guestName: gName.trim(),
                    phone: gPhone.trim(),
                    tier: gTier,
                    guestsCount: Number(gCount) || 1,
                    seatNote: gNote.trim(),
                    paymentStatus: effectiveStatus,
                    totalAmount: gPayStatus === "Unsettled" ? formTotalNum : 0,
                    advancePaid: gPayStatus === "Unsettled" ? Math.min(formTotalNum, formAdvanceNum) : 0,
                  });
                  setGName("");
                  setGPhone("");
                  setGNote("");
                  setGPayStatus("Paid");
                  setGTotal("");
                  setGAdvance("");
                  showToast(
                    effectiveStatus === "Unsettled"
                      ? `QR Pass created! ₹${formPendingNum.toLocaleString("en-IN")} pending balance will alert at gate.`
                      : "QR Pass created & ready to share on WhatsApp!"
                  );
                }}
                className="mt-4 space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-8">
                  <input required value={gName} onChange={(e) => setGName(e.target.value)} placeholder="Guest Name *" className={`col-span-2 rounded-xl border px-3 py-2.5 ${inputCls}`} />
                  <input value={gPhone} onChange={(e) => setGPhone(e.target.value)} placeholder="WhatsApp Phone" className={`rounded-xl border px-3 py-2.5 ${inputCls}`} />
                  <select value={gTier} onChange={(e) => setGTier(e.target.value as PassTier)} className={`rounded-xl border px-3 py-2.5 font-semibold ${inputCls}`}>
                    <option>VIP</option>
                    <option>General</option>
                    <option>Couple</option>
                    <option>Family</option>
                    <option>Staff</option>
                  </select>
                  <input type="number" min={1} value={gCount} onChange={(e) => setGCount(Number(e.target.value))} placeholder="Guests" className={`rounded-xl border px-3 py-2.5 ${inputCls}`} />
                  <select
                    value={gPayStatus}
                    onChange={(e) => setGPayStatus(e.target.value as "Paid" | "Unsettled")}
                    className={`col-span-2 rounded-xl border px-3 py-2.5 font-semibold whitespace-nowrap ${
                      gPayStatus === "Unsettled"
                        ? "border-amber-400 bg-amber-50 text-amber-900"
                        : inputCls
                    }`}
                  >
                    <option value="Paid">Paid (Settled)</option>
                    <option value="Unsettled">Unsettled (Advance Paid)</option>
                  </select>
                  <button type="submit" className="brand-bg col-span-2 rounded-xl py-2.5 font-bold text-white sm:col-span-1">
                    + Generate QR
                  </button>
                </div>

                {gPayStatus === "Unsettled" && (
                  <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-amber-800">
                        Total Amount (₹) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={gTotal}
                        onChange={(e) => setGTotal(e.target.value)}
                        placeholder="e.g. 8000"
                        className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-amber-800">
                        Advance Received (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={gAdvance}
                        onChange={(e) => setGAdvance(e.target.value)}
                        placeholder="e.g. 3000"
                        className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-bold text-slate-900"
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 sm:flex-col sm:items-start sm:justify-center">
                      <span className="text-[10px] font-bold uppercase text-amber-700">
                        Balance Pending
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-lg font-extrabold text-rose-600">
                        <IndianRupee className="h-4 w-4" />
                        {formPendingNum.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                )}
              </form>

              {bulkOpen && (
                <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-xs">
                  <p className="font-bold text-slate-900">
                    Paste guest list (one per line: <code>Name, Phone, Tier, Guests, Total(opt), Advance(opt)</code>)
                  </p>
                  <textarea
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-900"
                  />
                  <button
                    onClick={() => {
                      if (!activeEvent) return;
                      const rows = bulkText
                        .split(/\r?\n/)
                        .map((ln) => ln.split(",").map((c) => c.trim()))
                        .filter((cols) => cols[0])
                        .map((cols) => ({
                          guestName: cols[0],
                          phone: cols[1] || "",
                          tier: (["VIP", "General", "Couple", "Family", "Staff"].includes(cols[2])
                            ? cols[2]
                            : "General") as PassTier,
                          guestsCount: Number(cols[3]) || 1,
                          totalAmount: cols[4] !== undefined && cols[4] !== "" ? Number(cols[4]) : undefined,
                          advancePaid: cols[5] !== undefined && cols[5] !== "" ? Number(cols[5]) : undefined,
                        }));
                      const added = bulkCreatePasses(activeEvent.id, rows);
                      setBulkOpen(false);
                      showToast(`🎉 Generated ${added} unique QR passes in 1 click!`);
                    }}
                    className="brand-bg mt-2 rounded-xl px-5 py-2.5 font-bold text-white"
                  >
                    Generate All QR Passes
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {eventPasses.map((p) => {
                const passUrl = `${origin || "https://scaleflow-crm-kappa.vercel.app"}/pass/${p.id}`;
                const pending =
                  p.paymentStatus === "Unsettled"
                    ? Math.max(0, (p.totalAmount || 0) - (p.advancePaid || 0))
                    : 0;
                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-5 ${surface} ${
                      pending > 0 ? "ring-2 ring-amber-300/80" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          {p.tier} · {p.guestsCount} guest(s)
                        </span>
                        <h3 className="mt-1.5 text-base font-extrabold">{p.guestName}</h3>
                        <p className={`text-xs font-mono ${muted}`}>{p.code}</p>
                        <p className={`mt-1 text-[11px] font-bold ${
                          p.status === "Checked In"
                            ? "text-emerald-600"
                            : p.status === "Checked Out"
                            ? "text-slate-500"
                            : "text-amber-600"
                        }`}>
                          ● {p.status}
                        </p>
                      </div>
                      <QrCodeCanvas value={p.code} size={92} />
                    </div>

                    {pending > 0 ? (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
                        <span className="font-extrabold text-rose-700">
                          💰 Balance Pending: ₹{pending.toLocaleString("en-IN")}{" "}
                          <span className="font-semibold text-amber-800">
                            (Adv: ₹{(p.advancePaid || 0).toLocaleString("en-IN")})
                          </span>
                        </span>
                        <button
                          onClick={() => {
                            settlePassPayment(p.id);
                            showToast(`₹${pending.toLocaleString("en-IN")} marked Paid for ${p.guestName}!`);
                          }}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-700"
                        >
                          Mark Paid ✓
                        </button>
                      </div>
                    ) : (p.totalAmount || 0) > 0 ? (
                      <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                        Paid ₹{(p.totalAmount || 0).toLocaleString("en-IN")} ✓
                      </div>
                    ) : null}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/pass/${p.id}`}
                        target="_blank"
                        className="brand-bg inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Ticket
                      </Link>
                      <button
                        onClick={() => {
                          const balanceLine =
                            pending > 0
                              ? `\nAdvance Paid: ₹${(p.advancePaid || 0).toLocaleString("en-IN")} | Balance Payable at Entry: ₹${pending.toLocaleString("en-IN")}`
                              : "";
                          const msg = `Namaste ${p.guestName} ji! Aapka *${activeEvent?.name}* (${p.tier} Pass · ${p.guestsCount} Guests) ready hai.\nCode: *${p.code}*${balanceLine}\nEntry par ye QR pass dikhayein:\n${passUrl}`;
                          const phone = p.phone.replace(/\D/g, "").slice(-10);
                          window.open(
                            `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                            "_blank"
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </button>
                      <button
                        onClick={() => {
                          deletePass(p.id);
                          showToast("Pass removed");
                        }}
                        className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:text-rose-600 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: ANTI-DUPLICATE DOOR SCANNER */}
        {tab === "scanner" && (
          <div className="mx-auto max-w-2xl space-y-4">
            {/* Result Banner — pinned above scanner viewport for instant visibility */}
            <div ref={resultRef}>
              {lastOutcome && lastOutcome.result === "payment_pending" && lastOutcome.pass ? (
                <div className="rounded-3xl border-2 border-amber-500 bg-amber-50 p-5 text-center text-amber-950 shadow-xl">
                  <IndianRupee className="mx-auto h-10 w-10 rounded-full bg-amber-200 p-2 text-amber-900" />
                  <h3 className="mt-2 text-xl font-extrabold uppercase text-amber-900">
                    💰 PAYMENT PENDING AT GATE!
                  </h3>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {lastOutcome.pass.guestName} · {lastOutcome.pass.tier} ({lastOutcome.pass.guestsCount} guest(s))
                  </p>

                  <div className="mx-auto mt-3 grid max-w-md grid-cols-3 gap-2 rounded-2xl border border-amber-300 bg-white p-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-500">Total</p>
                      <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                        ₹{(lastOutcome.pass.totalAmount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-500">Advance Paid</p>
                      <p className="mt-0.5 text-sm font-extrabold text-emerald-700">
                        ₹{(lastOutcome.pass.advancePaid || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-rose-600">Balance Due</p>
                      <p className="mt-0.5 text-lg font-extrabold text-rose-600">
                        ₹{(lastOutcome.pendingAmount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                    <button
                      onClick={() => {
                        const amt = (lastOutcome.pendingAmount || 0).toLocaleString("en-IN");
                        handleScanResult(lastOutcome.pass!.code, { collectPayment: true });
                        showToast(`Collected ₹${amt} & Checked In!`);
                      }}
                      className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-emerald-700"
                    >
                      ✅ Collect ₹{(lastOutcome.pendingAmount || 0).toLocaleString("en-IN")} &amp; Check In
                    </button>
                    <button
                      onClick={() => {
                        handleScanResult(lastOutcome.pass!.code, { allowUnsettled: true });
                        showToast("Checked in with balance still pending.");
                      }}
                      className="rounded-xl border border-amber-400 bg-white px-4 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                    >
                      Allow Entry (Keep Pending)
                    </button>
                  </div>
                </div>
              ) : lastOutcome ? (
                <div
                  className={`rounded-3xl border-2 p-5 text-center shadow-xl ${
                    lastOutcome.result === "verified"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                      : lastOutcome.result === "checked_out"
                      ? "border-slate-400 bg-slate-100 text-slate-900"
                      : "animate-pulse border-rose-500 bg-rose-50 text-rose-950"
                  }`}
                >
                  {lastOutcome.result === "verified" ? (
                    <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="mx-auto h-10 w-10 text-rose-600" />
                  )}
                  <h3 className="mt-2 text-xl font-extrabold uppercase">
                    {lastOutcome.result === "verified"
                      ? "ACCESS GRANTED"
                      : lastOutcome.result === "duplicate"
                      ? "DUPLICATE BLOCKED!"
                      : lastOutcome.result === "checked_out"
                      ? "CHECKED OUT"
                      : "INVALID PASS"}
                  </h3>
                  <p className="mt-1 text-sm font-semibold">{lastOutcome.message}</p>
                  {lastOutcome.result === "duplicate" && lastOutcome.pass && (
                    <button
                      onClick={() => handleScanResult(lastOutcome.pass!.code, { forceReentry: true })}
                      className="mt-3 rounded-xl bg-slate-950 px-5 py-2 text-xs font-bold text-white"
                    >
                      Allow VIP Re-Entry (Override)
                    </button>
                  )}
                </div>
              ) : null}
            </div>

            <div className={`rounded-3xl border p-6 text-center shadow-xl ${surface}`}>
              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold dark:bg-slate-800">
                <button
                  onClick={() => setScanMode("checkin")}
                  className={`rounded-lg px-4 py-2 ${scanMode === "checkin" ? "bg-emerald-600 text-white" : "text-slate-600 dark:text-slate-300"}`}
                >
                  Check-In Mode
                </button>
                <button
                  onClick={() => setScanMode("checkout")}
                  className={`rounded-lg px-4 py-2 ${scanMode === "checkout" ? "bg-slate-900 text-white" : "text-slate-600 dark:text-slate-300"}`}
                >
                  Check-Out Mode
                </button>
              </div>

              {/* Camera Viewport */}
              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`mx-auto max-h-72 w-full object-cover ${camActive ? "block" : "hidden"}`}
                />
                <canvas ref={canvasRef} className="hidden" />
                {!camActive && (
                  <div className="py-10 text-slate-400">
                    <ScanLine className="mx-auto h-10 w-10 opacity-60" />
                    <p className="mt-2 text-xs">Tap Start Camera to scan live QR passes with your phone/laptop</p>
                  </div>
                )}
              </div>
              {camError && <p className="mt-2 text-xs font-semibold text-rose-600">{camError}</p>}

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {camActive ? (
                  <button
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white"
                  >
                    <CameraOff className="h-4 w-4" /> Stop Camera
                  </button>
                ) : (
                  <button
                    onClick={startCamera}
                    className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                  >
                    <Camera className="h-4 w-4" /> Start Live Camera Scanner
                  </button>
                )}
              </div>

              {/* Manual Scan + Instant Test Buttons */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualCode.trim()) return;
                  handleScanResult(manualCode);
                  setManualCode("");
                }}
                className="mt-5 flex gap-2"
              >
                <input
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Enter code (e.g. VIP-7K4M9P)..."
                  className={`flex-1 rounded-xl border px-3.5 py-2.5 font-mono text-sm uppercase ${inputCls}`}
                />
                <button type="submit" className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white">
                  Verify
                </button>
              </form>

              <div className="mt-3 flex flex-wrap justify-center gap-2 text-[11px]">
                <button
                  onClick={() => handleScanResult("VIP-7K4M9P")}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-700"
                >
                  Test Valid VIP Scan
                </button>
                <button
                  onClick={() => handleScanResult("FAM-9P5T4W")}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-bold text-amber-800"
                >
                  Test Payment Pending 💰
                </button>
                <button
                  onClick={() => handleScanResult("CPL-3X8R2N")}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-bold text-rose-700"
                >
                  Test Duplicate Alert 🚨
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: HOTEL CHECK-IN / CHECK-OUT & ROOM QR */}
        {tab === "hotel" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div className={`rounded-2xl border p-6 ${surface}`}>
                <h2 className="text-lg font-extrabold">Add Hotel Guest / Walk-In</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addHotelBooking({
                      guestName: hName.trim(),
                      phone: hPhone.trim(),
                      roomNo: hRoom.trim(),
                      checkInDate: hIn,
                      checkOutDate: hOut,
                      guestsCount: 2,
                      idType: hIdType,
                      idLast4: hId4.trim() || "0000",
                      status: "Pre-Arrival",
                    });
                    setHName("");
                    setHPhone("");
                    setHId4("");
                    showToast("Guest booking added! Share pre-arrival QR link on WhatsApp.");
                  }}
                  className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4"
                >
                  <input required value={hName} onChange={(e) => setHName(e.target.value)} placeholder="Guest Name *" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <input required value={hPhone} onChange={(e) => setHPhone(e.target.value)} placeholder="Phone *" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <input required value={hRoom} onChange={(e) => setHRoom(e.target.value)} placeholder="Room #" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <select value={hIdType} onChange={(e) => setHIdType(e.target.value as "Aadhaar" | "Passport" | "Driving License")} className={`rounded-lg border px-3 py-2 ${inputCls}`}>
                    <option>Aadhaar</option>
                    <option>Passport</option>
                    <option>Driving License</option>
                  </select>
                  <input type="date" value={hIn} onChange={(e) => setHIn(e.target.value)} className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <input type="date" value={hOut} onChange={(e) => setHOut(e.target.value)} className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <input value={hId4} onChange={(e) => setHId4(e.target.value)} placeholder="ID Last 4 digits" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <button type="submit" className="brand-bg rounded-lg py-2 font-bold text-white">+ Add Booking</button>
                </form>
              </div>

              <div className="space-y-3">
                {qr.hotelBookings.map((b) => (
                  <div key={b.id} className={`rounded-2xl border p-5 ${surface}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          Room {b.roomNo} · {b.code}
                        </span>
                        <h3 className="mt-1 text-base font-extrabold">{b.guestName}</h3>
                        <p className={`text-xs ${muted}`}>
                          {b.phone} · {b.checkInDate} → {b.checkOutDate} · {b.idType} ••{b.idLast4}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            b.status === "Checked In"
                              ? "bg-emerald-50 text-emerald-700"
                              : b.status === "Pre-Arrival"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {b.status}
                        </span>
                        {b.status === "Pre-Arrival" && (
                          <button
                            onClick={() => {
                              updateHotelBooking(b.id, { status: "Checked In" });
                              showToast(`${b.guestName} checked in to Room ${b.roomNo}!`);
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white"
                          >
                            Check In
                          </button>
                        )}
                        {b.status === "Checked In" && (
                          <button
                            onClick={() => {
                              updateHotelBooking(b.id, { status: "Checked Out" });
                              showToast(`Room ${b.roomNo} checked out!`);
                            }}
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white"
                          >
                            Check Out
                          </button>
                        )}
                      </div>
                    </div>

                    {b.requests.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        {b.requests.map((r) => (
                          <div
                            key={r.id}
                            className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                              r.resolved
                                ? "bg-slate-100 text-slate-400 line-through"
                                : "bg-amber-50 text-amber-900"
                            }`}
                          >
                            <span>🛎 {r.text}</span>
                            {!r.resolved && (
                              <button
                                onClick={() => resolveHotelRequest(b.id, r.id)}
                                className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700 shadow-sm"
                              >
                                Mark Done
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Printable Room / Pre-Arrival QR Standee */}
            <div className={`h-fit rounded-2xl border p-6 text-center ${surface} lg:col-span-4`}>
              <h3 className="text-base font-extrabold">Room & Pre-Arrival QR Standee</h3>
              <p className={`mt-1 text-xs ${muted}`}>
                Print and place in hotel rooms for Room Service, Housekeeping, & 1-tap Express Check-Out.
              </p>
              <input
                value={standeeRoom}
                onChange={(e) => setStandeeRoom(e.target.value)}
                placeholder="Room Number (e.g. 204)"
                className={`mt-4 w-full rounded-xl border px-3 py-2 text-center text-sm font-bold ${inputCls}`}
              />
              <div className="mt-5 flex justify-center">
                <QrCodeCanvas
                  value={`${origin || "https://scaleflow-crm-kappa.vercel.app"}/hotel-checkin/royal-heritage?room=${standeeRoom}`}
                  size={180}
                  downloadName={`room-${standeeRoom}-qr`}
                />
              </div>
              <Link
                href={`/hotel-checkin/royal-heritage?room=${standeeRoom}`}
                target="_blank"
                className="brand-text mt-4 inline-flex items-center gap-1 text-xs font-bold hover:underline"
              >
                Open Guest View <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* TAB 5: VISITORS + GOOGLE REVIEW SHIELD + CUSTOM QR */}
        {tab === "hub" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Smart Google Review Shield */}
            <div className={`rounded-2xl border p-6 ${surface}`}>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold">
                  <Star className="h-5 w-5 text-amber-500" /> Smart Google Review Shield
                </h2>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                  {qr.reviewConfig.positiveRedirects} sent to Google
                </span>
              </div>
              <p className={`mt-1 text-xs ${muted}`}>
                4–5★ guests go straight to Google Reviews. 1–3★ complaints come privately to you!
              </p>

              <div className="mt-4 space-y-2.5 text-xs">
                <input
                  value={qr.reviewConfig.businessName}
                  onChange={(e) => updateReviewConfig({ businessName: e.target.value })}
                  placeholder="Business Name"
                  className={`w-full rounded-xl border px-3 py-2 font-semibold ${inputCls}`}
                />
                <input
                  value={qr.reviewConfig.googleReviewUrl}
                  onChange={(e) => updateReviewConfig({ googleReviewUrl: e.target.value })}
                  placeholder="Google Review Link (https://g.page/r/...)"
                  className={`w-full rounded-xl border px-3 py-2 ${inputCls}`}
                />
              </div>

              <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-slate-200/60 p-4">
                <QrCodeCanvas
                  value={`${origin || "https://scaleflow-crm-kappa.vercel.app"}/review/${qr.reviewConfig.code}`}
                  size={150}
                  downloadName="google-review-shield-qr"
                />
                <Link
                  href={`/review/${qr.reviewConfig.code}`}
                  target="_blank"
                  className="brand-text inline-flex items-center gap-1 text-xs font-bold hover:underline"
                >
                  Test Review Shield Page <ExternalLink className="h-3 w-3" />
                </Link>
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-xs font-bold uppercase text-rose-600">
                  Private Owner Feedback ({qr.reviewConfig.privateFeedbacks.length})
                </p>
                {qr.reviewConfig.privateFeedbacks.map((fb) => (
                  <div key={fb.id} className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-950">
                    <p className="font-bold">
                      {"★".repeat(fb.rating)} · {fb.guestName} ({fb.phone})
                    </p>
                    <p className="mt-0.5">{fb.comment}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Office / Society Visitor Pass + Custom QR */}
            <div className="space-y-6">
              <div className={`rounded-2xl border p-6 ${surface}`}>
                <h2 className="flex items-center gap-2 text-lg font-extrabold">
                  <UserCheck className="h-5 w-5 text-emerald-600" /> Office / Society Visitor Gate Pass
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addVisitor({
                      name: vName.trim(),
                      phone: vPhone.trim(),
                      company: vComp.trim(),
                      purpose: vPurpose.trim(),
                      hostName: vHost.trim(),
                    });
                    setVName("");
                    setVPhone("");
                    setVComp("");
                    showToast("Visitor checked in!");
                  }}
                  className="mt-3 grid grid-cols-2 gap-2 text-xs"
                >
                  <input required value={vName} onChange={(e) => setVName(e.target.value)} placeholder="Visitor Name *" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <input required value={vPhone} onChange={(e) => setVPhone(e.target.value)} placeholder="Phone *" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <input value={vComp} onChange={(e) => setVComp(e.target.value)} placeholder="Company" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <input value={vHost} onChange={(e) => setVHost(e.target.value)} placeholder="Meeting Whom?" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <input value={vPurpose} onChange={(e) => setVPurpose(e.target.value)} placeholder="Purpose" className={`rounded-lg border px-3 py-2 ${inputCls}`} />
                  <button type="submit" className="brand-bg rounded-lg py-2 font-bold text-white">+ Log Entry</button>
                </form>

                <div className="mt-4 space-y-2">
                  {qr.visitors.map((v) => (
                    <div key={v.id} className="flex items-center justify-between rounded-xl border border-slate-200/50 p-3 text-xs">
                      <div>
                        <p className="font-bold">{v.name} {v.company ? `· ${v.company}` : ""}</p>
                        <p className={muted} suppressHydrationWarning>
                          {v.purpose} → {v.hostName} · {formatDateTime(v.enteredAt)}
                        </p>
                      </div>
                      {v.status === "Inside" ? (
                        <button
                          onClick={() => markVisitorExit(v.id)}
                          className="rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white"
                        >
                          Mark Exit
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400">Exited</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border p-6 text-center ${surface}`}>
                <h2 className="text-lg font-extrabold">Custom Instant QR Maker</h2>
                <p className={`mt-1 text-xs ${muted}`}>
                  Paste any Menu, Wi-Fi, Brochure, or Payment link to download a crisp PNG QR.
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder="https://..."
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs ${inputCls}`}
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(customUrl);
                      showToast("Link copied!");
                    }}
                    className="rounded-xl border px-3 py-2 text-xs font-bold"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-4 flex justify-center">
                  <QrCodeCanvas value={customUrl} size={150} downloadName="custom-smart-qr" />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
