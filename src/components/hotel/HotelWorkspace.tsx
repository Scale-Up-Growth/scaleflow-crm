"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BedDouble,
  CalendarDays,
  ClipboardPaste,
  Copy,
  Download,
  ExternalLink,
  FileText,
  IndianRupee,
  MessageCircle,
  Moon,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Wallet,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getIstDate } from "@/lib/attendance-store";
import {
  buildIcalExport,
  computeFolioTotals,
  getEffectiveRoomRate,
  parseOtaBookingPaste,
  useHotelStore,
} from "@/lib/hotel-store";
import { QrCodeCanvas } from "@/components/qr/QrCodeCanvas";
import type {
  BookingSource,
  RateSeason,
  RoomStatus,
  StayType,
} from "@/lib/hotel-types";

type HotelTab =
  | "rack"
  | "bookings"
  | "groups"
  | "housekeeping"
  | "kyc"
  | "audit";

const SAMPLE_MMT_SMS =
  "MakeMyTrip Booking Confirmed! Guest: Aarav Malhotra, Phone: 9876541234, Check-In: 2026-12-31, Check-Out: 2027-01-02, Tariff: ₹3,600 per night";

const EXTRA_ADDONS = [
  { label: "Extra Bed", amount: 800 },
  { label: "Early Check-In", amount: 500 },
  { label: "Late Check-Out", amount: 500 },
  { label: "Airport Cab", amount: 1200 },
];

export function HotelWorkspace() {
  const { state } = useAppStore();
  const {
    hotel,
    createReservation,
    createGroupBlock,
    updateReservationStatus,
    addFolioCharge,
    collectBalance,
    updateRoomStatus,
    updateRoomMaintenance,
    markAgentPaid,
    addLostFound,
    markLostFoundReturned,
    updateHotelSettings,
    resetHotelDemo,
  } = useHotelStore();

  const [tab, setTab] = useState<HotelTab>("rack");
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [digestLang, setDigestLang] = useState<"hinglish" | "english">("hinglish");

  // Booking form state
  const [otaPaste, setOtaPaste] = useState("");
  const [bRoomId, setBRoomId] = useState(hotel.rooms[0]?.id || "r-101");
  const [bName, setBName] = useState("");
  const [bPhone, setBPhone] = useState("");
  const [bNat, setBNat] = useState<"Indian" | "Foreign">("Indian");
  const [bIdType, setBIdType] = useState<"Aadhaar" | "Passport" | "Driving License">("Aadhaar");
  const [bIdNum, setBIdNum] = useState("");
  const [bGstin, setBGstin] = useState("");
  const [bStayType, setBStayType] = useState<StayType>("Nightly");
  const [bIn, setBIn] = useState(() => getIstDate(0));
  const [bOut, setBOut] = useState(() => getIstDate(2));
  const [bRate, setBRate] = useState("2400");
  const [bSource, setBSource] = useState<BookingSource>("Direct WhatsApp");
  const [bAdvance, setBAdvance] = useState("1000");
  const [bAgent, setBAgent] = useState("");
  const [bAgentPct, setBAgentPct] = useState("10");

  // Group block state
  const [gName, setGName] = useState("");
  const [gHost, setGHost] = useState("");
  const [gPhone, setGPhone] = useState("");
  const [gRooms, setGRooms] = useState<string[]>([]);
  const [gIn, setGIn] = useState(() => getIstDate(1));
  const [gOut, setGOut] = useState(() => getIstDate(3));
  const [gDisc, setGDisc] = useState("10");
  const [gAdv, setGAdv] = useState("10000");

  // Lost & Found form
  const [lfRoom, setLfRoom] = useState("203");
  const [lfGuest, setLfGuest] = useState("");
  const [lfPhone, setLfPhone] = useState("");
  const [lfItem, setLfItem] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const today = getIstDate(0);
  const next7Dates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => getIstDate(i)),
    []
  );

  const occupiedCount = hotel.rooms.filter((r) => r.status === "Occupied").length;
  const dirtyCount = hotel.rooms.filter((r) => r.status === "Dirty" || r.status === "Cleaning").length;
  const occupancyPct = Math.round((occupiedCount / Math.max(1, hotel.rooms.length)) * 100);

  const activeReservations = hotel.reservations.filter((r) => r.status !== "Cancelled");
  const totalRevenue = activeReservations.reduce(
    (s, r) => s + computeFolioTotals(r).grandTotal,
    0
  );
  const totalPendingBalance = activeReservations.reduce(
    (s, r) => s + computeFolioTotals(r).balanceDue,
    0
  );
  const directRevenue = activeReservations
    .filter(
      (r) =>
        r.source === "Direct WhatsApp" ||
        r.source === "Direct Website" ||
        r.source === "Walk-In" ||
        r.source === "Wedding Group"
    )
    .reduce((s, r) => s + computeFolioTotals(r).subtotal, 0);
  const otaCommissionSaved = Math.round(
    (directRevenue * (hotel.settings.otaCommissionPct || 20)) / 100
  );
  const foreignGuests = activeReservations.filter(
    (r) => r.nationality === "Foreign" && r.status !== "Checked Out"
  );

  const groupSummaries = useMemo(() => {
    const map = new Map<string, typeof activeReservations>();
    for (const r of activeReservations) {
      if (!r.groupName) continue;
      map.set(r.groupName, [...(map.get(r.groupName) || []), r]);
    }
    return [...map.entries()];
  }, [activeReservations]);

  const agentBookings = activeReservations.filter((r) => r.agentName);

  const applyOtaPaste = (raw: string) => {
    setOtaPaste(raw);
    const parsed = parseOtaBookingPaste(raw);
    if (parsed.guestName) setBName(parsed.guestName);
    if (parsed.phone) setBPhone(parsed.phone);
    setBSource(parsed.source);
    setBIn(parsed.checkIn);
    setBOut(parsed.checkOut);
    if (parsed.nightlyRate > 0) setBRate(String(parsed.nightlyRate));
    showToast(`Parsed ${parsed.source} booking! Ready to confirm ✓`);
  };

  const handleRoomPick = (roomId: string, stay: StayType = bStayType) => {
    setBRoomId(roomId);
    const rm = hotel.rooms.find((r) => r.id === roomId);
    if (rm) {
      setBRate(String(getEffectiveRoomRate(rm, stay, hotel.settings.rateSeason)));
    }
  };

  const exportPoliceCsv = () => {
    const header =
      "BookingCode,Room,GuestName,Phone,Nationality,IDType,IDNumber,FormCRequired,CheckIn,CheckOut,Source,Status";
    const rows = activeReservations.map(
      (r) =>
        `"${r.bookingCode}","${r.roomNumber}","${r.guestName}","${r.phone}","${r.nationality}","${r.idType}","${r.idNumber}","${r.nationality === "Foreign" ? "YES (24h FRRO)" : "No"}","${r.checkIn}","${r.checkOut}","${r.source}","${r.status}"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `police-formc-register-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Police / Form-C Register CSV downloaded!");
  };

  const downloadIcal = () => {
    const ics = buildIcalExport(hotel.settings.propertyName, hotel.reservations);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hotel-calendar-${today}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("iCal (.ics) feed exported for Airbnb / Booking.com!");
  };

  const nightAuditText = useMemo(() => {
    if (digestLang === "hinglish") {
      return `🌙 ${hotel.settings.propertyName} — 9 PM Night Audit (${today})\n🏨 Occupancy: ${occupiedCount}/${hotel.rooms.length} Rooms (${occupancyPct}%)\n💰 Total Folio Value: ₹${totalRevenue.toLocaleString("en-IN")}\n⏳ Pending Balance Due: ₹${totalPendingBalance.toLocaleString("en-IN")}\n🎉 OTA Commission Saved: ₹${otaCommissionSaved.toLocaleString("en-IN")} (Direct/Group!)\n🧹 Dirty / Cleaning Rooms: ${dirtyCount}\n🛂 Foreign Guests (Form-C): ${foreignGuests.length}\n⭐ Private Owner Reviews Caught: ${hotel.privateReviews.length}`;
    }
    return `${hotel.settings.propertyName} — 9 PM Night Audit Report (${today})\n• Occupancy: ${occupiedCount}/${hotel.rooms.length} (${occupancyPct}%)\n• Total Revenue: ₹${totalRevenue.toLocaleString("en-IN")}\n• Pending Balances: ₹${totalPendingBalance.toLocaleString("en-IN")}\n• OTA Commission Saved: ₹${otaCommissionSaved.toLocaleString("en-IN")}\n• Dirty / Cleaning Rooms: ${dirtyCount}\n• Form-C Alerts (FRRO): ${foreignGuests.length}\n• Private Feedback Caught: ${hotel.privateReviews.length}`;
  }, [
    digestLang,
    hotel.settings.propertyName,
    hotel.rooms.length,
    hotel.privateReviews.length,
    today,
    occupiedCount,
    occupancyPct,
    totalRevenue,
    totalPendingBalance,
    otaCommissionSaved,
    dirtyCount,
    foreignGuests.length,
  ]);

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
        <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href="/" className="shrink-0 rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex min-w-0 items-center gap-2">
              <span className="brand-bg flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white">
                <BedDouble className="h-4 w-4" />
              </span>
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-extrabold">
                  {hotel.settings.propertyName}
                </span>
                <span className={`block truncate text-[10px] font-medium ${muted}`}>
                  {state.brand.brandName} Hotel PMS · Direct &amp; GST
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Link href="/app" className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 xl:inline-flex">
              CRM ↗
            </Link>
            <Link href="/restaurant-app" className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 xl:inline-flex">
              Restaurant ↗
            </Link>
            <Link href="/book-room" target="_blank" className="hidden rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 md:inline-flex">
              Direct Booking Link ↗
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
                resetHotelDemo();
                setOtaPaste("");
                showToast("Hotel PMS demo data reset!");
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
              { id: "rack", label: "Room Rack & Tape", icon: BedDouble },
              { id: "bookings", label: `Bookings & OTA (${activeReservations.length})`, icon: CalendarDays },
              { id: "groups", label: `Wedding & Groups (${groupSummaries.length})`, icon: Users },
              { id: "housekeeping", label: `Housekeeping${dirtyCount ? ` (${dirtyCount})` : ""}`, icon: Sparkles },
              { id: "kyc", label: "KYC, Agents & iCal", icon: ShieldCheck },
              { id: "audit", label: "Night Audit & Setup", icon: Wallet },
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
        {/* TAB 1: ROOM RACK & 7-DAY TAPE CHART */}
        {tab === "rack" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Occupancy</p>
                <p className="mt-1.5 text-2xl font-extrabold text-indigo-600">{occupancyPct}%</p>
                <p className={`mt-1 text-xs ${muted}`}>{occupiedCount}/{hotel.rooms.length} rooms</p>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Folio Revenue</p>
                <p className="mt-1.5 text-2xl font-extrabold">₹{totalRevenue.toLocaleString("en-IN")}</p>
                <p className={`mt-1 text-xs ${muted}`}>Incl. GST &amp; extras</p>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Pending Balance</p>
                <p className="mt-1.5 text-2xl font-extrabold text-amber-600">
                  ₹{totalPendingBalance.toLocaleString("en-IN")}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>Collect at checkout</p>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Dirty / Clean</p>
                <p className="mt-1.5 text-2xl font-extrabold text-rose-600">{dirtyCount}</p>
                <p className={`mt-1 text-xs ${muted}`}>{foreignGuests.length} Form-C alert(s)</p>
              </div>
              <div className="col-span-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950 sm:p-5 lg:col-span-1">
                <p className="text-[11px] font-bold uppercase text-emerald-700">OTA Comm. Saved</p>
                <p className="mt-1.5 text-2xl font-extrabold text-emerald-700">
                  ₹{otaCommissionSaved.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  @{hotel.settings.otaCommissionPct}% saved vs MMT
                </p>
              </div>
            </div>

            {/* Season Rate Switcher + Room Rack */}
            <div className={`rounded-2xl border p-5 ${surface}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold">Live Room Rack ({hotel.rooms.length} Rooms)</h2>
                  <p className={`text-xs ${muted}`}>Tap any room to jump straight to booking or folio</p>
                </div>
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-bold dark:bg-slate-800">
                  {(["Regular", "Weekend +20%", "Peak +35%"] as RateSeason[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        updateHotelSettings({ rateSeason: s });
                        showToast(`Switched rates to ${s}!`);
                      }}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        hotel.settings.rateSeason === s
                          ? "brand-bg text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {hotel.rooms.map((rm) => {
                  const activeRes = activeReservations.find(
                    (r) => r.roomId === rm.id && (r.status === "Checked In" || r.status === "Reserved")
                  );
                  const bal = activeRes ? computeFolioTotals(activeRes).balanceDue : 0;
                  const rate = getEffectiveRoomRate(rm, "Nightly", hotel.settings.rateSeason);
                  return (
                    <button
                      key={rm.id}
                      onClick={() => {
                        handleRoomPick(rm.id);
                        setTab("bookings");
                      }}
                      className={`flex flex-col rounded-2xl border p-4 text-left transition hover:shadow-md ${
                        rm.status === "Occupied"
                          ? "border-indigo-400 bg-indigo-50/70 text-indigo-950"
                          : rm.status === "Dirty"
                          ? "border-rose-400 bg-rose-50/70 text-rose-950"
                          : rm.status === "Cleaning"
                          ? "border-amber-400 bg-amber-50/70 text-amber-950"
                          : rm.status === "Maintenance"
                          ? "border-slate-400 bg-slate-200/80 text-slate-900"
                          : "border-emerald-300 bg-emerald-50/60 text-emerald-950"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-extrabold">{rm.number}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold shadow-sm">
                          {rm.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-bold opacity-85">{rm.category}</p>
                      <p className="text-xs font-extrabold">₹{rate.toLocaleString("en-IN")}/nt</p>
                      {activeRes ? (
                        <div className="mt-2 space-y-0.5 text-[11px] font-semibold">
                          <p className="truncate">👤 {activeRes.guestName}</p>
                          {bal > 0 && (
                            <p className="text-[10px] font-extrabold text-amber-800">
                              Due ₹{bal.toLocaleString("en-IN")}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="mt-2 text-[10px] font-semibold opacity-75">
                          {rm.status === "Dirty"
                            ? "Needs cleaning"
                            : rm.status === "Cleaning"
                            ? "Cleaning in progress"
                            : rm.status === "Maintenance"
                            ? "Under maintenance"
                            : `3h: ₹${rm.hourly3Rate} · Ready`}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 7-Day Visual Occupancy Tape Chart */}
            <div className={`overflow-x-auto rounded-2xl border p-5 ${surface}`}>
              <h2 className="text-base font-extrabold">7-Day Visual Room Calendar (Tape Chart)</h2>
              <p className={`mb-3 text-xs ${muted}`}>Spot open rooms at a glance — zero double bookings!</p>
              <table className="w-full min-w-[680px] border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="border border-slate-200/70 bg-slate-50 px-3 py-2 text-left font-bold text-slate-700">
                      Room
                    </th>
                    {next7Dates.map((d) => (
                      <th
                        key={d}
                        className="border border-slate-200/70 bg-slate-50 px-2 py-2 text-center font-bold text-slate-700"
                        suppressHydrationWarning
                      >
                        {d.slice(5)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hotel.rooms.map((rm) => (
                    <tr key={rm.id}>
                      <td className="border border-slate-200/70 px-3 py-2 font-extrabold">
                        {rm.number} <span className={`font-normal ${muted}`}>{rm.category}</span>
                      </td>
                      {next7Dates.map((d) => {
                        const hit = activeReservations.find(
                          (r) =>
                            r.roomId === rm.id &&
                            r.status !== "Checked Out" &&
                            r.checkIn <= d &&
                            r.checkOut > d
                        );
                        return (
                          <td
                            key={d}
                            className={`border border-slate-200/70 px-2 py-2 text-center text-[10px] font-bold ${
                              hit
                                ? hit.status === "Checked In"
                                  ? "bg-indigo-100 text-indigo-900"
                                  : "bg-amber-100 text-amber-900"
                                : "text-emerald-600"
                            }`}
                          >
                            {hit ? hit.guestName.split(" ")[0] : "Open"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: BOOKINGS, SMART PASTE OTA & FOLIO ADD-ONS */}
        {tab === "bookings" && (
          <div className="space-y-6">
            {/* Smart Paste OTA SMS/Email Bar */}
            <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-emerald-50/50 p-5 text-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                    <ClipboardPaste className="h-3 w-3" /> ₹0 Smart Paste OTA Importer
                  </span>
                  <h2 className="mt-1 text-lg font-extrabold">
                    Paste MakeMyTrip / Goibibo / Booking.com SMS
                  </h2>
                </div>
                <button
                  onClick={() => applyOtaPaste(SAMPLE_MMT_SMS)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                >
                  Try Sample MMT SMS 📋
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  value={otaPaste}
                  onChange={(e) => setOtaPaste(e.target.value)}
                  placeholder="Paste OTA confirmation message here..."
                  className="flex-1 min-w-[220px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <button
                  onClick={() => otaPaste.trim() && applyOtaPaste(otaPaste)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
                >
                  Parse &amp; Auto-Fill
                </button>
              </div>

              {/* Fast Booking Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!bName.trim()) return;
                  const created = createReservation({
                    roomId: bRoomId,
                    guestName: bName.trim(),
                    phone: bPhone.trim(),
                    nationality: bNat,
                    idType: bIdType,
                    idNumber: bIdNum.trim(),
                    guestGstin: bGstin.trim(),
                    stayType: bStayType,
                    checkIn: bIn,
                    checkOut: bOut,
                    nightlyRate: Number(bRate) || 2400,
                    source: bSource,
                    advancePaid: Number(bAdvance) || 0,
                    status: bIn <= today ? "Checked In" : "Reserved",
                    agentName: bSource === "Agent / Driver" ? bAgent : "",
                    agentCommissionPct: bSource === "Agent / Driver" ? Number(bAgentPct) || 10 : 0,
                  });
                  if (created) {
                    setBName("");
                    setBPhone("");
                    setBIdNum("");
                    setBGstin("");
                    showToast(`Booked ${created.bookingCode} in Room ${created.roomNumber}!`);
                  }
                }}
                className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-6"
              >
                <select
                  value={bRoomId}
                  onChange={(e) => handleRoomPick(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                >
                  {hotel.rooms.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      Rm {rm.number} ({rm.category})
                    </option>
                  ))}
                </select>
                <input required value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Guest Name *" className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold" />
                <input value={bPhone} onChange={(e) => setBPhone(e.target.value)} placeholder="WhatsApp Phone" className="rounded-xl border border-slate-200 bg-white px-3 py-2" />
                <select
                  value={bStayType}
                  onChange={(e) => {
                    const st = e.target.value as StayType;
                    setBStayType(st);
                    handleRoomPick(bRoomId, st);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  <option>Nightly</option>
                  <option>Hourly (3h)</option>
                  <option>Hourly (6h)</option>
                </select>
                <select
                  value={bSource}
                  onChange={(e) => setBSource(e.target.value as BookingSource)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  <option>Direct WhatsApp</option>
                  <option>Walk-In</option>
                  <option>Direct Website</option>
                  <option>Wedding Group</option>
                  <option>MakeMyTrip</option>
                  <option>Booking.com</option>
                  <option>Agent / Driver</option>
                </select>

                <input type="date" value={bIn} onChange={(e) => setBIn(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2.5 py-2" />
                <input type="date" value={bOut} onChange={(e) => setBOut(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2.5 py-2" />
                <input type="number" value={bRate} onChange={(e) => setBRate(e.target.value)} placeholder="Rate ₹" className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold" />
                <input type="number" value={bAdvance} onChange={(e) => setBAdvance(e.target.value)} placeholder="Advance ₹" className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold" />
                <select value={bNat} onChange={(e) => setBNat(e.target.value as "Indian" | "Foreign")} className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold">
                  <option value="Indian">Indian Guest</option>
                  <option value="Foreign">Foreign (Form-C)</option>
                </select>
                <input value={bGstin} onChange={(e) => setBGstin(e.target.value)} placeholder="Guest GSTIN (opt)" className="rounded-xl border border-slate-200 bg-white px-3 py-2 uppercase" />

                <select value={bIdType} onChange={(e) => setBIdType(e.target.value as "Aadhaar" | "Passport" | "Driving License")} className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                  <option>Aadhaar</option>
                  <option>Passport</option>
                  <option>Driving License</option>
                </select>
                <input value={bIdNum} onChange={(e) => setBIdNum(e.target.value)} placeholder="ID Number (Last 4 / Full)" className="rounded-xl border border-slate-200 bg-white px-3 py-2" />
                {bSource === "Agent / Driver" && (
                  <>
                    <input value={bAgent} onChange={(e) => setBAgent(e.target.value)} placeholder="Agent / Driver Name" className="rounded-xl border border-slate-200 bg-white px-3 py-2" />
                    <input type="number" value={bAgentPct} onChange={(e) => setBAgentPct(e.target.value)} placeholder="Comm %" className="rounded-xl border border-slate-200 bg-white px-3 py-2" />
                  </>
                )}
                <button type="submit" className="brand-bg col-span-2 rounded-xl py-2.5 font-extrabold text-white">
                  + Confirm Reservation
                </button>
              </form>
            </div>

            {/* Active Reservations List */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {activeReservations.map((r) => {
                const f = computeFolioTotals(r);
                const folioUrl = `${origin || "https://scaleflow-crm-kappa.vercel.app"}/folio/${r.id}`;
                return (
                  <div key={r.id} className={`flex flex-col rounded-2xl border p-5 ${surface}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            Room {r.roomNumber} · {r.bookingCode}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {r.source}
                          </span>
                          {r.nationality === "Foreign" && (
                            <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              ⚠ Form-C
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-base font-extrabold">{r.guestName}</h3>
                        <p className={`text-xs ${muted}`}>
                          {r.checkIn} → {r.checkOut} ({r.stayType}) · {r.nights} nt × ₹{r.nightlyRate}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          r.status === "Checked In"
                            ? "bg-emerald-50 text-emerald-700"
                            : r.status === "Reserved"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>

                    {/* Folio Summary + Balance Due */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900">
                      <span>
                        Total: <strong>₹{f.grandTotal.toLocaleString("en-IN")}</strong>{" "}
                        <span className="text-slate-500">(GST {f.gstPercent}%)</span> · Adv: ₹{f.advancePaid.toLocaleString("en-IN")}
                      </span>
                      {f.balanceDue > 0 ? (
                        <button
                          onClick={() => {
                            collectBalance(r.id);
                            showToast(`Collected ₹${f.balanceDue.toLocaleString("en-IN")} from ${r.guestName}!`);
                          }}
                          className="rounded-lg bg-amber-500 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-amber-600"
                        >
                          💰 Collect Due ₹{f.balanceDue.toLocaleString("en-IN")}
                        </button>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Paid in Full ✓
                        </span>
                      )}
                    </div>

                    {/* 1-Tap Folio Add-Ons */}
                    {r.status !== "Checked Out" && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {EXTRA_ADDONS.map((ad) => (
                          <button
                            key={ad.label}
                            onClick={() => {
                              addFolioCharge(r.id, ad.label, ad.amount);
                              showToast(`Added ${ad.label} (₹${ad.amount}) to Room ${r.roomNumber} folio!`);
                            }}
                            className="rounded-lg border border-indigo-200 bg-indigo-50/60 px-2 py-1 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100"
                          >
                            + {ad.label} ₹{ad.amount}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap gap-2 pt-4">
                      {r.status === "Reserved" && (
                        <button
                          onClick={() => {
                            updateReservationStatus(r.id, "Checked In");
                            showToast(`${r.guestName} checked in to Room ${r.roomNumber}!`);
                          }}
                          className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                        >
                          Check In
                        </button>
                      )}
                      {r.status === "Checked In" && (
                        <button
                          onClick={() => {
                            updateReservationStatus(r.id, "Checked Out");
                            showToast(`Room ${r.roomNumber} checked out & marked Dirty!`);
                          }}
                          className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white"
                        >
                          Check Out
                        </button>
                      )}
                      <Link
                        href={`/folio/${r.id}`}
                        target="_blank"
                        className="brand-bg inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-white"
                      >
                        <FileText className="h-3.5 w-3.5" /> GST Folio &amp; Review QR
                      </Link>
                      <button
                        onClick={() => {
                          const msg = `Namaste ${r.guestName} ji! Your stay at *${hotel.settings.propertyName}* (Room ${r.roomNumber}, ${r.bookingCode}).\nView GST Bill / Balance & Pay UPI:\n${folioUrl}`;
                          const phone = r.phone.replace(/\D/g, "").slice(-10);
                          window.open(
                            `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                            "_blank"
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: WEDDING & CORPORATE GROUP BLOCKS */}
        {tab === "groups" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`h-fit rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${surface}`}>
              <h2 className="text-lg font-extrabold">💍 Block Rooms for Wedding / Group</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!gName.trim() || !gHost.trim() || gRooms.length === 0) {
                    showToast("Enter group name, host & select at least 1 room!");
                    return;
                  }
                  const cnt = createGroupBlock({
                    groupName: gName,
                    hostName: gHost,
                    phone: gPhone,
                    roomIds: gRooms,
                    checkIn: gIn,
                    checkOut: gOut,
                    discountPct: Number(gDisc) || 0,
                    totalAdvance: Number(gAdv) || 0,
                  });
                  setGName("");
                  setGHost("");
                  setGPhone("");
                  setGRooms([]);
                  showToast(`Blocked ${cnt} rooms under "${gName}"!`);
                }}
                className="mt-4 space-y-2.5 text-xs"
              >
                <input required value={gName} onChange={(e) => setGName(e.target.value)} placeholder="Group Name (e.g. Sharma Wedding)" className={`w-full rounded-xl border px-3 py-2 ${inputCls}`} />
                <input required value={gHost} onChange={(e) => setGHost(e.target.value)} placeholder="Host / Organizer Name" className={`w-full rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={gPhone} onChange={(e) => setGPhone(e.target.value)} placeholder="Host WhatsApp Phone" className={`w-full rounded-xl border px-3 py-2 ${inputCls}`} />
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={gIn} onChange={(e) => setGIn(e.target.value)} className={`rounded-xl border px-2.5 py-2 ${inputCls}`} />
                  <input type="date" value={gOut} onChange={(e) => setGOut(e.target.value)} className={`rounded-xl border px-2.5 py-2 ${inputCls}`} />
                  <input type="number" value={gDisc} onChange={(e) => setGDisc(e.target.value)} placeholder="Group Disc %" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                  <input type="number" value={gAdv} onChange={(e) => setGAdv(e.target.value)} placeholder="Total Advance ₹" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                </div>
                <p className="pt-1 font-bold text-slate-500">Pick Rooms to Block ({gRooms.length} selected):</p>
                <div className="flex flex-wrap gap-1.5">
                  {hotel.rooms.map((rm) => {
                    const checked = gRooms.includes(rm.id);
                    return (
                      <button
                        type="button"
                        key={rm.id}
                        onClick={() =>
                          setGRooms((prev) =>
                            checked ? prev.filter((id) => id !== rm.id) : [...prev, rm.id]
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1.5 font-bold ${
                          checked
                            ? "brand-bg border-transparent text-white"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        Rm {rm.number}
                      </button>
                    );
                  })}
                </div>
                <button type="submit" className="brand-bg w-full rounded-xl py-3 font-extrabold text-white">
                  + Create Group Block
                </button>
              </form>
            </div>

            <div className="space-y-4 lg:col-span-7">
              {groupSummaries.length === 0 ? (
                <div className={`rounded-2xl border p-8 text-center text-sm ${muted} ${surface}`}>
                  No group blocks yet.
                </div>
              ) : (
                groupSummaries.map(([name, list]) => {
                  const total = list.reduce((s, r) => s + computeFolioTotals(r).grandTotal, 0);
                  const adv = list.reduce((s, r) => s + r.advancePaid, 0);
                  const bal = Math.max(0, total - adv);
                  return (
                    <div key={name} className={`rounded-2xl border p-5 ${surface}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            {list.length} Room(s) Blocked
                          </span>
                          <h3 className="mt-1.5 text-lg font-extrabold">{name}</h3>
                          <p className={`text-xs ${muted}`}>
                            Host: {list[0]?.guestName} · Rooms: {list.map((r) => r.roomNumber).join(", ")}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-bold uppercase text-slate-500">Master Total</p>
                          <p className="text-xl font-extrabold">₹{total.toLocaleString("en-IN")}</p>
                          <p className="text-xs font-bold text-amber-600">
                            Due: ₹{bal.toLocaleString("en-IN")} (Adv ₹{adv.toLocaleString("en-IN")})
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          const msg = `Namaste ${list[0]?.guestName} ji! *${name}* group booking confirmed at ${hotel.settings.propertyName}.\nRooms: ${list.map((r) => r.roomNumber).join(", ")}\nMaster Total: ₹${total.toLocaleString("en-IN")} | Advance: ₹${adv.toLocaleString("en-IN")} | Balance: ₹${bal.toLocaleString("en-IN")}`;
                          const phone = (list[0]?.phone || "").replace(/\D/g, "").slice(-10);
                          window.open(
                            `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                            "_blank"
                          );
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Group Confirmation
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 4: HOUSEKEEPING & LOST & FOUND */}
        {tab === "housekeeping" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`rounded-2xl border p-5 sm:p-6 lg:col-span-7 ${surface}`}>
              <h2 className="text-lg font-extrabold">Live Housekeeping Board</h2>
              <p className={`text-xs ${muted}`}>Checkout auto-marks rooms Dirty — staff tap once to mark Clean &amp; Ready!</p>
              <div className="mt-4 space-y-2.5">
                {hotel.rooms.map((rm) => (
                  <div
                    key={rm.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 text-xs ${
                      rm.status === "Dirty"
                        ? "border-rose-300 bg-rose-50/70 text-slate-900"
                        : rm.status === "Cleaning"
                        ? "border-amber-300 bg-amber-50/70 text-slate-900"
                        : "border-slate-200/70"
                    }`}
                  >
                    <div>
                      <p className="font-extrabold">
                        Room {rm.number} · {rm.category}{" "}
                        <span className={`font-normal ${muted}`}>({rm.housekeeper})</span>
                      </p>
                      {rm.maintenanceNote && (
                        <p className="text-[11px] font-semibold text-rose-700">
                          🔧 {rm.maintenanceNote}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={rm.status}
                        onChange={(e) => {
                          updateRoomStatus(rm.id, e.target.value as RoomStatus);
                          showToast(`Room ${rm.number} marked ${e.target.value}!`);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-900"
                      >
                        <option>Available</option>
                        <option>Occupied</option>
                        <option>Dirty</option>
                        <option>Cleaning</option>
                        <option>Maintenance</option>
                      </select>
                      {rm.status === "Dirty" && (
                        <button
                          onClick={() => updateRoomStatus(rm.id, "Cleaning")}
                          className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-[10px] font-bold text-white"
                        >
                          Start Clean
                        </button>
                      )}
                      {rm.status === "Cleaning" && (
                        <button
                          onClick={() => updateRoomStatus(rm.id, "Available")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white"
                        >
                          Ready ✓
                        </button>
                      )}
                      <button
                        onClick={() => {
                          const note = rm.maintenanceNote ? "" : "AC / Plumbing check needed";
                          updateRoomMaintenance(rm.id, note);
                          showToast(note ? `Flagged Room ${rm.number} maintenance` : `Cleared Room ${rm.number}!`);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-bold text-slate-600"
                      >
                        {rm.maintenanceNote ? "Clear Fix" : "Flag Fix"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Lost & Found Register */}
            <div className={`h-fit rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${surface}`}>
              <h2 className="flex items-center gap-1.5 text-lg font-extrabold">
                <Search className="h-5 w-5 text-indigo-600" /> Lost &amp; Found Register
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!lfItem.trim()) return;
                  addLostFound({
                    roomNumber: lfRoom,
                    guestName: lfGuest.trim() || "Unknown Guest",
                    phone: lfPhone.trim(),
                    itemDesc: lfItem.trim(),
                    foundDate: today,
                  });
                  setLfGuest("");
                  setLfPhone("");
                  setLfItem("");
                  showToast("Item logged in Lost & Found!");
                }}
                className="mt-3 grid grid-cols-2 gap-2 text-xs"
              >
                <input value={lfRoom} onChange={(e) => setLfRoom(e.target.value)} placeholder="Room #" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={lfGuest} onChange={(e) => setLfGuest(e.target.value)} placeholder="Guest Name" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={lfPhone} onChange={(e) => setLfPhone(e.target.value)} placeholder="Phone" className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <input required value={lfItem} onChange={(e) => setLfItem(e.target.value)} placeholder="Found item (e.g. Charger / Watch) *" className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <button type="submit" className="brand-bg col-span-2 rounded-xl py-2.5 font-bold text-white">
                  + Log Found Item
                </button>
              </form>

              <div className="mt-4 space-y-2.5">
                {hotel.lostFound.map((lf) => (
                  <div key={lf.id} className="rounded-xl border border-slate-200/70 p-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold">{lf.itemDesc}</p>
                        <p className={muted}>Room {lf.roomNumber} · {lf.guestName} · {lf.foundDate}</p>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${lf.status === "Returned" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                        {lf.status}
                      </span>
                    </div>
                    {lf.status === "Found" && (
                      <div className="mt-2 flex gap-2">
                        <button
                          onClick={() => {
                            const msg = `Namaste ${lf.guestName} ji! Aapka *${lf.itemDesc}* Room ${lf.roomNumber} (${hotel.settings.propertyName}) mein mila hai. Batayein courier karein ya aap collect kar lenge?`;
                            const phone = lf.phone.replace(/\D/g, "").slice(-10);
                            window.open(
                              `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                              "_blank"
                            );
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-[10px] font-bold text-white"
                        >
                          <MessageCircle className="h-3 w-3" /> Alert Guest
                        </button>
                        <button
                          onClick={() => {
                            markLostFoundReturned(lf.id);
                            showToast("Marked Returned ✓");
                          }}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-[10px] font-bold text-white"
                        >
                          Returned ✓
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: KYC, FORM-C, AGENT KHATA & FREE iCAL */}
        {tab === "kyc" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              {/* Police & Form-C Register */}
              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold">Digital KYC &amp; Police / Form-C Register</h2>
                    <p className={`text-xs ${muted}`}>{foreignGuests.length} Foreign guest(s) need FRRO Form-C within 24h</p>
                  </div>
                  <button
                    onClick={exportPoliceCsv}
                    className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Export Police CSV
                  </button>
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  {activeReservations.map((r) => (
                    <div
                      key={r.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        r.nationality === "Foreign"
                          ? "border-rose-300 bg-rose-50/70 text-slate-900"
                          : "border-slate-200/70"
                      }`}
                    >
                      <div>
                        <p className="font-bold">
                          Rm {r.roomNumber} · {r.guestName}{" "}
                          {r.nationality === "Foreign" && (
                            <span className="ml-1 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                              ⚠ FORM-C (24h FRRO)
                            </span>
                          )}
                        </p>
                        <p className={muted}>
                          {r.idType}: {r.idNumber} · {r.nationality} · {r.checkIn} → {r.checkOut}
                        </p>
                      </div>
                      <span className="font-bold text-indigo-600">{r.status}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Agent / Cab Driver Commission Khata */}
              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h2 className="text-lg font-extrabold">🚗 Travel Agent &amp; Cab Driver Commission Khata</h2>
                <div className="mt-3 space-y-2.5 text-xs">
                  {agentBookings.length === 0 ? (
                    <p className={muted}>No agent bookings yet.</p>
                  ) : (
                    agentBookings.map((r) => {
                      const f = computeFolioTotals(r);
                      const comm = Math.round((f.roomSubtotal * r.agentCommissionPct) / 100);
                      return (
                        <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 p-3.5">
                          <div>
                            <p className="font-extrabold">{r.agentName} ({r.agentCommissionPct}%)</p>
                            <p className={muted}>Guest: {r.guestName} (Rm {r.roomNumber}) · Comm: ₹{comm}</p>
                          </div>
                          {r.agentPaid ? (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                              Paid ₹{comm} ✓
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                markAgentPaid(r.id);
                                showToast(`Paid ₹${comm} commission to ${r.agentName}!`);
                              }}
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white"
                            >
                              Mark Paid ₹{comm} ✓
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Free iCal Sync & Direct Booking QR */}
            <div className="space-y-6 lg:col-span-5">
              <div className={`rounded-2xl border p-5 sm:p-6 text-center ${surface}`}>
                <h2 className="text-lg font-extrabold">0% Commission Direct Booking Link</h2>
                <p className={`mt-1 text-xs ${muted}`}>
                  Put this QR on reception, Instagram bio &amp; Google Maps to save 20% MMT/Goibibo fees!
                </p>
                <div className="mt-4 flex justify-center">
                  <QrCodeCanvas
                    value={`${origin || "https://scaleflow-crm-kappa.vercel.app"}/book-room`}
                    size={160}
                    downloadName="hotel-direct-booking-qr"
                  />
                </div>
                <Link
                  href="/book-room"
                  target="_blank"
                  className="brand-bg mt-4 inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                >
                  Open Direct Booking Page <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h3 className="text-base font-extrabold">📅 Free iCal (.ics) OTA Sync</h3>
                <p className={`mt-1 text-xs ${muted}`}>
                  Sync dates free with Airbnb, Booking.com &amp; Agoda — zero monthly channel manager fees.
                </p>
                <button
                  onClick={downloadIcal}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Export Property .ics Feed
                </button>
                <input
                  value={hotel.settings.icalImportUrl}
                  onChange={(e) => updateHotelSettings({ icalImportUrl: e.target.value })}
                  placeholder="Paste Airbnb / Booking.com iCal URL..."
                  className={`mt-3 w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: 9 PM NIGHT AUDIT & PROPERTY SETUP */}
        {tab === "audit" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`h-fit rounded-2xl border p-5 sm:p-6 lg:col-span-6 ${surface}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold">9 PM Owner Night Audit Digest</h2>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold">
                  <button
                    onClick={() => setDigestLang("hinglish")}
                    className={`rounded-md px-2 py-1 ${digestLang === "hinglish" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                  >
                    Hinglish
                  </button>
                  <button
                    onClick={() => setDigestLang("english")}
                    className={`rounded-md px-2 py-1 ${digestLang === "english" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                  >
                    English
                  </button>
                </div>
              </div>
              <pre
                className="mt-3 whitespace-pre-wrap rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 font-sans text-xs leading-relaxed text-slate-900"
                suppressHydrationWarning
              >
                {nightAuditText}
              </pre>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(nightAuditText);
                    showToast("Night audit copied!");
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
                <button
                  onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(nightAuditText)}`, "_blank")}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </button>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-6">
              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h3 className="text-base font-extrabold">Property, GST &amp; Review Shield Setup</h3>
                <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Property Name</label>
                    <input value={hotel.settings.propertyName} onChange={(e) => updateHotelSettings({ propertyName: e.target.value })} placeholder="Property Name" className={`w-full rounded-xl border px-3 py-2 font-semibold ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">City</label>
                    <input value={hotel.settings.city} onChange={(e) => updateHotelSettings({ city: e.target.value })} placeholder="City" className={`w-full rounded-xl border px-3 py-2 ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">UPI ID (for Dynamic Bill QR)</label>
                    <input value={hotel.settings.upiId} onChange={(e) => updateHotelSettings({ upiId: e.target.value })} placeholder="UPI ID" className={`w-full rounded-xl border px-3 py-2 font-mono ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Hotel GSTIN</label>
                    <input value={hotel.settings.gstin} onChange={(e) => updateHotelSettings({ gstin: e.target.value })} placeholder="GSTIN" className={`w-full rounded-xl border px-3 py-2 font-mono ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Avg OTA Commission %</label>
                    <input type="number" value={hotel.settings.otaCommissionPct} onChange={(e) => updateHotelSettings({ otaCommissionPct: Number(e.target.value) || 20 })} placeholder="OTA Comm %" className={`w-full rounded-xl border px-3 py-2 ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">Google Review Link</label>
                    <input value={hotel.settings.googleReviewUrl} onChange={(e) => updateHotelSettings({ googleReviewUrl: e.target.value })} placeholder="Google Review URL" className={`w-full rounded-xl border px-3 py-2 ${inputCls}`} />
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <h3 className="flex items-center gap-1.5 text-base font-extrabold">
                  <AlertTriangle className="h-4 w-4 text-rose-500" /> Private Guest Feedback ({hotel.privateReviews.length})
                </h3>
                <p className={`text-xs ${muted}`}>1–3★ ratings submitted on bills land privately here instead of Google!</p>
                <div className="mt-3 space-y-2 text-xs">
                  {hotel.privateReviews.length === 0 ? (
                    <p className={muted}>No private complaints logged yet.</p>
                  ) : (
                    hotel.privateReviews.map((rv) => (
                      <div key={rv.id} className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-950">
                        <p className="font-bold">
                          {"★".repeat(rv.rating)} · {rv.guestName} (Rm {rv.roomNumber})
                        </p>
                        <p className="mt-0.5">{rv.comment}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
