"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  HotelBooking,
  PassTier,
  QrAppState,
  QrEvent,
  QrPass,
  ReviewConfig,
  ScanLog,
  ScanOutcome,
  VisitorEntry,
} from "./qr-types";
import { getSupabaseClient } from "./supabase";
import { useAppStore } from "./store";

const QR_STORAGE_KEY = "scaleflow_qr_v1";

function relTime(hoursAgo = 0): string {
  return new Date(Date.now() - hoursAgo * 3600000).toISOString();
}

function todayPlus(days = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function makeCode(prefix: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

export const DEFAULT_QR_STATE: QrAppState = {
  events: [
    {
      id: "evt-ny2027",
      name: "Royal Gala Night & VIP Party 2027",
      type: "Party / Event",
      date: todayPlus(0),
      venue: "Emerald Lawn, Jaipur",
      capacity: 250,
    },
    {
      id: "evt-summit",
      name: "MSME Growth Summit",
      type: "Workshop",
      date: todayPlus(7),
      venue: "CyberHub Hall, Gurugram",
      capacity: 150,
    },
  ],
  activeEventId: "evt-ny2027",
  passes: [
    {
      id: "pass-1",
      code: "VIP-7K4M9P",
      eventId: "evt-ny2027",
      guestName: "Rahul Sharma",
      phone: "9810123456",
      tier: "VIP",
      guestsCount: 2,
      seatNote: "VIP Table A-1",
      status: "Pending",
      checkedInAt: null,
      checkedOutAt: null,
      scanCount: 0,
      createdAt: relTime(12),
      paymentStatus: "Paid",
      totalAmount: 5000,
      advancePaid: 5000,
    },
    {
      id: "pass-2",
      code: "CPL-3X8R2N",
      eventId: "evt-ny2027",
      guestName: "Ananya & Kabir Mehta",
      phone: "9825098765",
      tier: "Couple",
      guestsCount: 2,
      seatNote: "Poolside Zone",
      status: "Checked In",
      checkedInAt: relTime(1),
      checkedOutAt: null,
      scanCount: 1,
      createdAt: relTime(24),
      paymentStatus: "Paid",
      totalAmount: 4000,
      advancePaid: 4000,
    },
    {
      id: "pass-3",
      code: "FAM-9P5T4W",
      eventId: "evt-ny2027",
      guestName: "Vikram Patel Family",
      phone: "9876511223",
      tier: "Family",
      guestsCount: 4,
      seatNote: "Family Lounge B-3",
      status: "Pending",
      checkedInAt: null,
      checkedOutAt: null,
      scanCount: 0,
      createdAt: relTime(8),
      paymentStatus: "Unsettled",
      totalAmount: 8000,
      advancePaid: 3000,
    },
    {
      id: "pass-4",
      code: "GEN-2H6D8Q",
      eventId: "evt-summit",
      guestName: "Priya Nair",
      phone: "9848055667",
      tier: "General",
      guestsCount: 1,
      seatNote: "Row C · Seat 14",
      status: "Pending",
      checkedInAt: null,
      checkedOutAt: null,
      scanCount: 0,
      createdAt: relTime(5),
      paymentStatus: "Paid",
      totalAmount: 1500,
      advancePaid: 1500,
    },
  ],
  hotelBookings: [
    {
      id: "hb-1",
      code: "HTL-204A",
      guestName: "Sandeep Malhotra",
      phone: "9811223344",
      roomNo: "204",
      checkInDate: todayPlus(-1),
      checkOutDate: todayPlus(1),
      guestsCount: 2,
      idType: "Aadhaar",
      idLast4: "4829",
      status: "Checked In",
      requests: [
        {
          id: "req-1",
          text: "Extra 2 bath towels & morning tea at 8 AM",
          at: relTime(2),
          resolved: false,
        },
      ],
      createdAt: relTime(30),
    },
    {
      id: "hb-2",
      code: "HTL-301B",
      guestName: "Meera Kapoor",
      phone: "9822334455",
      roomNo: "301",
      checkInDate: todayPlus(0),
      checkOutDate: todayPlus(2),
      guestsCount: 3,
      idType: "Passport",
      idLast4: "9104",
      status: "Pre-Arrival",
      requests: [],
      createdAt: relTime(10),
    },
    {
      id: "hb-3",
      code: "HTL-108C",
      guestName: "Arjun Verma",
      phone: "9871122334",
      roomNo: "108",
      checkInDate: todayPlus(-3),
      checkOutDate: todayPlus(0),
      guestsCount: 1,
      idType: "Driving License",
      idLast4: "7321",
      status: "Checked Out",
      requests: [],
      createdAt: relTime(75),
    },
  ],
  visitors: [
    {
      id: "vis-1",
      name: "Karan Joshi",
      phone: "9893044556",
      company: "Apex Logistics",
      purpose: "Vendor Meeting",
      hostName: "Aarav Sharma",
      status: "Inside",
      enteredAt: relTime(1),
      exitedAt: null,
    },
    {
      id: "vis-2",
      name: "Neha Bansal",
      phone: "9878011223",
      company: "BrightPrint Co",
      purpose: "Sample Delivery",
      hostName: "Reception Desk",
      status: "Exited",
      enteredAt: relTime(5),
      exitedAt: relTime(4),
    },
  ],
  reviewConfig: {
    code: "demo-review",
    businessName: "Royal Heritage Hotel & Lawn",
    googleReviewUrl: "https://g.page/r/example-google-review/review",
    positiveRedirects: 18,
    privateFeedbacks: [
      {
        id: "fb-1",
        rating: 2,
        guestName: "Amit S.",
        phone: "9810998877",
        comment: "Valet parking took 15 minutes during peak evening rush.",
        at: relTime(14),
      },
    ],
  },
  scanLogs: [
    {
      id: "log-1",
      code: "CPL-3X8R2N",
      guestName: "Ananya & Kabir Mehta",
      result: "verified",
      message: "Checked In successfully · Couple (2 guests)",
      at: relTime(1),
    },
  ],
};

export interface ScanOptions {
  forceReentry?: boolean;
  collectPayment?: boolean;
  allowUnsettled?: boolean;
}

interface QrStoreContextValue {
  qr: QrAppState;
  qrHydrated: boolean;
  createEvent: (evt: Omit<QrEvent, "id">) => QrEvent;
  setActiveEventId: (id: string) => void;
  createPass: (data: Omit<QrPass, "id" | "code" | "status" | "checkedInAt" | "checkedOutAt" | "scanCount" | "createdAt">) => QrPass;
  bulkCreatePasses: (
    eventId: string,
    rows: Array<{
      guestName: string;
      phone: string;
      tier: PassTier;
      guestsCount: number;
      totalAmount?: number;
      advancePaid?: number;
    }>
  ) => number;
  deletePass: (id: string) => void;
  settlePassPayment: (passId: string) => void;
  scanPassCode: (rawCode: string, mode: "checkin" | "checkout", options?: ScanOptions) => ScanOutcome;
  addHotelBooking: (data: Omit<HotelBooking, "id" | "code" | "requests" | "createdAt">) => HotelBooking;
  updateHotelBooking: (id: string, patch: Partial<HotelBooking>) => void;
  addHotelRequest: (bookingIdOrRoom: string, text: string, isCheckout?: boolean) => boolean;
  resolveHotelRequest: (bookingId: string, reqId: string) => void;
  addVisitor: (data: Omit<VisitorEntry, "id" | "status" | "enteredAt" | "exitedAt">) => VisitorEntry;
  markVisitorExit: (id: string) => void;
  updateReviewConfig: (patch: Partial<ReviewConfig>) => void;
  recordPositiveReview: () => void;
  submitPrivateFeedback: (fb: { rating: number; guestName: string; phone: string; comment: string }) => void;
  resetQrDemo: () => void;
}

const QrStoreContext = createContext<QrStoreContextValue | null>(null);

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function hydratePasses(passes?: QrPass[]): QrPass[] | undefined {
  if (!Array.isArray(passes)) return undefined;
  return passes.map((p) => ({
    ...p,
    paymentStatus: p.paymentStatus || "Paid",
    totalAmount: p.totalAmount ?? 0,
    advancePaid: p.advancePaid ?? 0,
  }));
}

export function QrStoreProvider({ children }: { children: React.ReactNode }) {
  const { auth } = useAppStore();
  const [qr, setQr] = useState<QrAppState>(DEFAULT_QR_STATE);
  const [qrHydrated, setQrHydrated] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(QR_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<QrAppState>;
        setQr((prev) => ({
          ...prev,
          ...parsed,
          passes: hydratePasses(parsed.passes) || prev.passes,
        }));
      }
    } catch {
      // keep defaults
    } finally {
      setQrHydrated(true);
    }
  }, []);

  // Load from Supabase if workspace table exists
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb || !auth.workspaceId || auth.cloudStatus !== "connected") return;
    sb.from("qr_workspaces")
      .select("data")
      .eq("workspace_id", auth.workspaceId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data?.data) {
          const remote = data.data as Partial<QrAppState>;
          setQr((prev) => ({
            ...prev,
            ...remote,
            passes: hydratePasses(remote.passes) || prev.passes,
          }));
        }
      });
  }, [auth.workspaceId, auth.cloudStatus]);

  // Persist locally + cross-tab + optional Supabase sync
  useEffect(() => {
    if (!qrHydrated) return;
    try {
      window.localStorage.setItem(QR_STORAGE_KEY, JSON.stringify(qr));
    } catch {
      // ignore
    }
    const sb = getSupabaseClient();
    if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
      void sb
        .from("qr_workspaces")
        .upsert({
          workspace_id: auth.workspaceId,
          data: qr,
          updated_at: new Date().toISOString(),
        })
        .then(() => undefined);
    }
  }, [qr, qrHydrated, auth.workspaceId, auth.cloudStatus]);

  // Cross-tab instant sync (so /pass/[id] or /review/[code] updates /qr-app live!)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === QR_STORAGE_KEY && e.newValue) {
        try {
          setQr(JSON.parse(e.newValue) as QrAppState);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const createEvent = useCallback((evt: Omit<QrEvent, "id">): QrEvent => {
    const created: QrEvent = { ...evt, id: uid("evt") };
    setQr((prev) => ({
      ...prev,
      events: [created, ...prev.events],
      activeEventId: created.id,
    }));
    return created;
  }, []);

  const setActiveEventId = useCallback((id: string) => {
    setQr((prev) => ({ ...prev, activeEventId: id }));
  }, []);

  const createPass = useCallback(
    (
      data: Omit<QrPass, "id" | "code" | "status" | "checkedInAt" | "checkedOutAt" | "scanCount" | "createdAt">
    ): QrPass => {
      const prefix =
        data.tier === "VIP"
          ? "VIP"
          : data.tier === "Couple"
          ? "CPL"
          : data.tier === "Family"
          ? "FAM"
          : data.tier === "Staff"
          ? "STF"
          : "GEN";
      const totalAmount = Math.max(0, Number(data.totalAmount) || 0);
      const advancePaid = Math.max(0, Math.min(totalAmount || Number.MAX_SAFE_INTEGER, Number(data.advancePaid) || 0));
      const paymentStatus = data.paymentStatus || "Paid";
      const created: QrPass = {
        ...data,
        paymentStatus,
        totalAmount,
        advancePaid: paymentStatus === "Paid" && totalAmount > 0 ? totalAmount : advancePaid,
        id: uid("pass"),
        code: makeCode(prefix),
        status: "Pending",
        checkedInAt: null,
        checkedOutAt: null,
        scanCount: 0,
        createdAt: new Date().toISOString(),
      };
      setQr((prev) => ({ ...prev, passes: [created, ...prev.passes] }));
      return created;
    },
    []
  );

  const bulkCreatePasses = useCallback(
    (
      eventId: string,
      rows: Array<{
        guestName: string;
        phone: string;
        tier: PassTier;
        guestsCount: number;
        totalAmount?: number;
        advancePaid?: number;
      }>
    ) => {
      const now = new Date().toISOString();
      const created: QrPass[] = rows
        .filter((r) => r.guestName.trim())
        .map((r) => {
          const prefix =
            r.tier === "VIP" ? "VIP" : r.tier === "Couple" ? "CPL" : r.tier === "Family" ? "FAM" : "GEN";
          const totalAmount = Math.max(0, Number(r.totalAmount) || 0);
          const hasAdvanceCol = r.advancePaid !== undefined && Number.isFinite(Number(r.advancePaid));
          const advancePaid = hasAdvanceCol
            ? Math.max(0, Math.min(totalAmount || Number.MAX_SAFE_INTEGER, Number(r.advancePaid) || 0))
            : totalAmount;
          const isUnsettled = totalAmount > 0 && advancePaid < totalAmount;
          return {
            id: uid("pass"),
            code: makeCode(prefix),
            eventId,
            guestName: r.guestName.trim(),
            phone: r.phone.trim(),
            tier: r.tier,
            guestsCount: Math.max(1, r.guestsCount || 1),
            seatNote: "",
            status: "Pending",
            checkedInAt: null,
            checkedOutAt: null,
            scanCount: 0,
            createdAt: now,
            paymentStatus: isUnsettled ? "Unsettled" : "Paid",
            totalAmount,
            advancePaid,
          };
        });
      setQr((prev) => ({ ...prev, passes: [...created, ...prev.passes] }));
      return created.length;
    },
    []
  );

  const deletePass = useCallback((id: string) => {
    setQr((prev) => ({ ...prev, passes: prev.passes.filter((p) => p.id !== id) }));
  }, []);

  const settlePassPayment = useCallback((passId: string) => {
    setQr((prev) => {
      const target = prev.passes.find((p) => p.id === passId);
      if (!target) return prev;
      const pending = Math.max(0, (target.totalAmount || 0) - (target.advancePaid || 0));
      const log: ScanLog = {
        id: uid("log"),
        code: target.code,
        guestName: target.guestName,
        result: "verified",
        message: `Payment Settled (₹${pending.toLocaleString("en-IN")} received) — Marked Paid`,
        at: new Date().toISOString(),
      };
      return {
        ...prev,
        passes: prev.passes.map((p) =>
          p.id === passId
            ? { ...p, paymentStatus: "Paid", advancePaid: p.totalAmount || 0 }
            : p
        ),
        scanLogs: [log, ...prev.scanLogs].slice(0, 50),
      };
    });
  }, []);

  const scanPassCode = useCallback(
    (rawCode: string, mode: "checkin" | "checkout", options?: ScanOptions): ScanOutcome => {
      const cleaned = rawCode.trim().toUpperCase();
      // Support full URLs like https://.../pass/pass-1 or codes like VIP-7K4M9P
      const passMatch = qr.passes.find(
        (p) =>
          p.code.toUpperCase() === cleaned ||
          cleaned.endsWith(`/PASS/${p.id.toUpperCase()}`) ||
          p.id.toUpperCase() === cleaned
      );

      const now = new Date().toISOString();

      if (!passMatch) {
        const log: ScanLog = {
          id: uid("log"),
          code: cleaned,
          guestName: "Unknown",
          result: "invalid",
          message: "Invalid or unrecognized QR code!",
          at: now,
        };
        setQr((prev) => ({ ...prev, scanLogs: [log, ...prev.scanLogs].slice(0, 50) }));
        return { result: "invalid", message: log.message };
      }

      if (mode === "checkout") {
        const updated: QrPass = {
          ...passMatch,
          status: "Checked Out",
          checkedOutAt: now,
          scanCount: passMatch.scanCount + 1,
        };
        const log: ScanLog = {
          id: uid("log"),
          code: passMatch.code,
          guestName: passMatch.guestName,
          result: "checked_out",
          message: `Checked Out · ${passMatch.tier} (${passMatch.guestsCount} guests)`,
          at: now,
        };
        setQr((prev) => ({
          ...prev,
          passes: prev.passes.map((p) => (p.id === passMatch.id ? updated : p)),
          scanLogs: [log, ...prev.scanLogs].slice(0, 50),
        }));
        return { result: "checked_out", message: log.message, pass: updated };
      }

      // Check-in mode: anti-duplicate protection!
      if (passMatch.status === "Checked In" && !options?.forceReentry && !options?.collectPayment) {
        const t = passMatch.checkedInAt
          ? new Date(passMatch.checkedInAt).toLocaleTimeString("en-IN", {
              hour: "numeric",
              minute: "2-digit",
            })
          : "earlier";
        const msg = `ALREADY CHECKED IN at ${t}! Possible duplicate / screenshot blocked.`;
        const log: ScanLog = {
          id: uid("log"),
          code: passMatch.code,
          guestName: passMatch.guestName,
          result: "duplicate",
          message: msg,
          at: now,
        };
        setQr((prev) => ({ ...prev, scanLogs: [log, ...prev.scanLogs].slice(0, 50) }));
        return { result: "duplicate", message: msg, pass: passMatch };
      }

      // Unsettled / pending balance check at gate!
      const pending =
        passMatch.paymentStatus === "Unsettled"
          ? Math.max(0, (passMatch.totalAmount || 0) - (passMatch.advancePaid || 0))
          : 0;

      if (pending > 0 && !options?.collectPayment && !options?.allowUnsettled) {
        const msg = `PAYMENT PENDING: ₹${pending.toLocaleString("en-IN")} balance due at gate!`;
        const log: ScanLog = {
          id: uid("log"),
          code: passMatch.code,
          guestName: passMatch.guestName,
          result: "payment_pending",
          message: `${msg} (Adv paid: ₹${(passMatch.advancePaid || 0).toLocaleString("en-IN")})`,
          at: now,
        };
        setQr((prev) => ({ ...prev, scanLogs: [log, ...prev.scanLogs].slice(0, 50) }));
        return {
          result: "payment_pending",
          message: msg,
          pass: passMatch,
          pendingAmount: pending,
        };
      }

      const settled = Boolean(options?.collectPayment && pending > 0);
      const updated: QrPass = {
        ...passMatch,
        paymentStatus: settled ? "Paid" : passMatch.paymentStatus || "Paid",
        advancePaid: settled ? passMatch.totalAmount || 0 : passMatch.advancePaid ?? 0,
        status: "Checked In",
        checkedInAt: now,
        scanCount: passMatch.scanCount + 1,
      };
      const msg = settled
        ? `Collected ₹${pending.toLocaleString("en-IN")} balance & Checked In · ${passMatch.tier} (${passMatch.guestsCount} guests)`
        : options?.allowUnsettled && pending > 0
        ? `Checked In with ₹${pending.toLocaleString("en-IN")} balance still pending · ${passMatch.tier} (${passMatch.guestsCount} guests)`
        : options?.forceReentry
        ? `VIP Re-Entry Approved · ${passMatch.tier} (${passMatch.guestsCount} guests)`
        : `VERIFIED — Welcome ${passMatch.guestName} · ${passMatch.tier} (${passMatch.guestsCount} guests)`;
      const log: ScanLog = {
        id: uid("log"),
        code: passMatch.code,
        guestName: passMatch.guestName,
        result: "verified",
        message: msg,
        at: now,
      };
      setQr((prev) => ({
        ...prev,
        passes: prev.passes.map((p) => (p.id === passMatch.id ? updated : p)),
        scanLogs: [log, ...prev.scanLogs].slice(0, 50),
      }));
      return { result: "verified", message: msg, pass: updated };
    },
    [qr.passes]
  );

  const addHotelBooking = useCallback(
    (data: Omit<HotelBooking, "id" | "code" | "requests" | "createdAt">): HotelBooking => {
      const created: HotelBooking = {
        ...data,
        id: uid("hb"),
        code: makeCode("HTL"),
        requests: [],
        createdAt: new Date().toISOString(),
      };
      setQr((prev) => ({ ...prev, hotelBookings: [created, ...prev.hotelBookings] }));
      return created;
    },
    []
  );

  const updateHotelBooking = useCallback((id: string, patch: Partial<HotelBooking>) => {
    setQr((prev) => ({
      ...prev,
      hotelBookings: prev.hotelBookings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  }, []);

  const addHotelRequest = useCallback(
    (bookingIdOrRoom: string, text: string, isCheckout = false): boolean => {
      let found = false;
      const now = new Date().toISOString();
      setQr((prev) => ({
        ...prev,
        hotelBookings: prev.hotelBookings.map((b) => {
          if (b.id === bookingIdOrRoom || b.roomNo === bookingIdOrRoom || b.code === bookingIdOrRoom) {
            found = true;
            return {
              ...b,
              status: isCheckout ? "Checked Out" : b.status,
              requests: [{ id: uid("req"), text, at: now, resolved: false }, ...b.requests],
            };
          }
          return b;
        }),
      }));
      return found;
    },
    []
  );

  const resolveHotelRequest = useCallback((bookingId: string, reqId: string) => {
    setQr((prev) => ({
      ...prev,
      hotelBookings: prev.hotelBookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              requests: b.requests.map((r) => (r.id === reqId ? { ...r, resolved: true } : r)),
            }
          : b
      ),
    }));
  }, []);

  const addVisitor = useCallback(
    (data: Omit<VisitorEntry, "id" | "status" | "enteredAt" | "exitedAt">): VisitorEntry => {
      const created: VisitorEntry = {
        ...data,
        id: uid("vis"),
        status: "Inside",
        enteredAt: new Date().toISOString(),
        exitedAt: null,
      };
      setQr((prev) => ({ ...prev, visitors: [created, ...prev.visitors] }));
      return created;
    },
    []
  );

  const markVisitorExit = useCallback((id: string) => {
    setQr((prev) => ({
      ...prev,
      visitors: prev.visitors.map((v) =>
        v.id === id ? { ...v, status: "Exited", exitedAt: new Date().toISOString() } : v
      ),
    }));
  }, []);

  const updateReviewConfig = useCallback((patch: Partial<ReviewConfig>) => {
    setQr((prev) => ({ ...prev, reviewConfig: { ...prev.reviewConfig, ...patch } }));
  }, []);

  const recordPositiveReview = useCallback(() => {
    setQr((prev) => ({
      ...prev,
      reviewConfig: {
        ...prev.reviewConfig,
        positiveRedirects: prev.reviewConfig.positiveRedirects + 1,
      },
    }));
  }, []);

  const submitPrivateFeedback = useCallback(
    (fb: { rating: number; guestName: string; phone: string; comment: string }) => {
      setQr((prev) => ({
        ...prev,
        reviewConfig: {
          ...prev.reviewConfig,
          privateFeedbacks: [
            { ...fb, id: uid("fb"), at: new Date().toISOString() },
            ...prev.reviewConfig.privateFeedbacks,
          ],
        },
      }));
    },
    []
  );

  const resetQrDemo = useCallback(() => {
    setQr(DEFAULT_QR_STATE);
    try {
      window.localStorage.removeItem(QR_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <QrStoreContext.Provider
      value={{
        qr,
        qrHydrated,
        createEvent,
        setActiveEventId,
        createPass,
        bulkCreatePasses,
        deletePass,
        settlePassPayment,
        scanPassCode,
        addHotelBooking,
        updateHotelBooking,
        addHotelRequest,
        resolveHotelRequest,
        addVisitor,
        markVisitorExit,
        updateReviewConfig,
        recordPositiveReview,
        submitPrivateFeedback,
        resetQrDemo,
      }}
    >
      {children}
    </QrStoreContext.Provider>
  );
}

export function useQrStore(): QrStoreContextValue {
  const ctx = useContext(QrStoreContext);
  if (!ctx) throw new Error("useQrStore must be used inside QrStoreProvider");
  return ctx;
}
