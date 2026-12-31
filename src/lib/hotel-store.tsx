"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getIstDate } from "./attendance-store";
import { getSupabaseClient } from "./supabase";
import { useAppStore } from "./store";
import type {
  BookingSource,
  HotelAppState,
  HotelReservation,
  HotelReviewFeedback,
  HotelRoom,
  HotelSettings,
  LostFoundItem,
  RateSeason,
  RoomStatus,
  StayType,
} from "./hotel-types";

const HOTEL_STORAGE_KEY = "scaleflow_hotel_v1";

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getSeasonMultiplier(season: RateSeason): number {
  if (season === "Weekend +20%") return 1.2;
  if (season === "Peak +35%") return 1.35;
  return 1;
}

export function getEffectiveRoomRate(
  room: HotelRoom,
  stayType: StayType,
  season: RateSeason
): number {
  const mult = getSeasonMultiplier(season);
  if (stayType === "Hourly (3h)") return Math.round(room.hourly3Rate * mult);
  if (stayType === "Hourly (6h)") return Math.round(room.hourly6Rate * mult);
  return Math.round(room.baseTariff * mult);
}

export function getIndianHotelGstPercent(nightlyRate: number): number {
  if (nightlyRate <= 1000) return 0;
  if (nightlyRate <= 7500) return 12;
  return 18;
}

export function calcNights(checkIn: string, checkOut: string, stayType: StayType): number {
  if (stayType !== "Nightly") return 1;
  const d1 = new Date(checkIn);
  const d2 = new Date(checkOut);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 1;
  return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000));
}

export function computeFolioTotals(res: HotelReservation) {
  const roomSubtotal = res.nightlyRate * Math.max(1, res.nights || 1);
  const extrasSubtotal = res.extraCharges.reduce((s, c) => s + c.amount, 0);
  const subtotal = roomSubtotal + extrasSubtotal;
  const gstPercent = getIndianHotelGstPercent(res.nightlyRate);
  const gstAmount = Math.round((subtotal * gstPercent) / 100);
  const cgst = Math.round(gstAmount / 2);
  const sgst = gstAmount - cgst;
  const grandTotal = subtotal + gstAmount;
  const advancePaid = Math.max(0, res.advancePaid || 0);
  const balanceDue = Math.max(0, grandTotal - advancePaid);
  return {
    roomSubtotal,
    extrasSubtotal,
    subtotal,
    gstPercent,
    cgst,
    sgst,
    gstAmount,
    grandTotal,
    advancePaid,
    balanceDue,
  };
}

export function parseOtaBookingPaste(text: string): {
  guestName: string;
  phone: string;
  source: BookingSource;
  checkIn: string;
  checkOut: string;
  nightlyRate: number;
} {
  const lower = text.toLowerCase();
  let source: BookingSource = "MakeMyTrip";
  if (lower.includes("booking.com")) source = "Booking.com";
  else if (lower.includes("makemytrip") || lower.includes("mmt") || lower.includes("goibibo")) {
    source = "MakeMyTrip";
  } else if (lower.includes("whatsapp")) source = "Direct WhatsApp";
  else if (lower.includes("agent") || lower.includes("driver")) source = "Agent / Driver";

  const phoneMatch = text.match(/(?:\+?91[\s-]?)?([6-9]\d{9})/);
  const phone = phoneMatch ? phoneMatch[1] : "";

  const nameMatch = text.match(/(?:Guest|Name|Booked by)\s*[:\-]\s*([A-Za-z .]+)/i);
  const guestName = nameMatch ? nameMatch[1].trim() : "";

  const dateMatches = text.match(/\b(\d{4}-\d{2}-\d{2})\b/g);
  const checkIn = dateMatches?.[0] || getIstDate(0);
  const checkOut = dateMatches?.[1] || getIstDate(1);

  const amtMatch = text.match(/(?:₹|INR|Rs\.?)\s*([\d,]+)/i);
  const nightlyRate = amtMatch ? Number(amtMatch[1].replace(/,/g, "")) || 0 : 0;

  return { guestName, phone, source, checkIn, checkOut, nightlyRate };
}

export function buildIcalExport(
  propertyName: string,
  reservations: HotelReservation[]
): string {
  const cleanDate = (d: string) => d.replace(/-/g, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${propertyName}//Hotel PMS//EN`,
    "CALSCALE:GREGORIAN",
  ];
  for (const r of reservations) {
    if (r.status === "Cancelled") continue;
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${r.id}@scaleflow.in`);
    lines.push(`DTSTART;VALUE=DATE:${cleanDate(r.checkIn)}`);
    lines.push(`DTEND;VALUE=DATE:${cleanDate(r.checkOut)}`);
    lines.push(`SUMMARY:Room ${r.roomNumber} - ${r.guestName} (${r.source})`);
    lines.push(`DESCRIPTION:Booking ${r.bookingCode} | Status: ${r.status}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function buildDefaultHotelState(): HotelAppState {
  const today = getIstDate(0);
  const tomorrow = getIstDate(1);
  const day2 = getIstDate(2);
  const day3 = getIstDate(3);
  const yesterday = getIstDate(-1);

  const settings: HotelSettings = {
    propertyName: "Royal Heritage Hotel & Resort",
    city: "Jaipur, Rajasthan",
    upiId: "royalheritage@upi",
    gstin: "08AAACR5566K1Z2",
    otaCommissionPct: 20,
    rateSeason: "Regular",
    googleReviewUrl: "https://g.page/r/example-hotel-review/review",
    icalImportUrl: "",
  };

  const rooms: HotelRoom[] = [
    { id: "r-101", number: "101", name: "Deluxe Courtyard", category: "Deluxe", baseTariff: 2400, hourly3Rate: 999, hourly6Rate: 1599, status: "Available", housekeeper: "Ramesh", maintenanceNote: "" },
    { id: "r-102", number: "102", name: "Deluxe Garden", category: "Deluxe", baseTariff: 2400, hourly3Rate: 999, hourly6Rate: 1599, status: "Occupied", housekeeper: "Ramesh", maintenanceNote: "" },
    { id: "r-103", number: "103", name: "Deluxe King", category: "Deluxe", baseTariff: 2600, hourly3Rate: 1099, hourly6Rate: 1699, status: "Available", housekeeper: "Sunita", maintenanceNote: "" },
    { id: "r-104", number: "104", name: "Deluxe Twin", category: "Deluxe", baseTariff: 2600, hourly3Rate: 1099, hourly6Rate: 1699, status: "Available", housekeeper: "Sunita", maintenanceNote: "" },
    { id: "r-201", number: "201", name: "Super Deluxe Balcony", category: "Super Deluxe", baseTariff: 3600, hourly3Rate: 1499, hourly6Rate: 2299, status: "Occupied", housekeeper: "Mohan", maintenanceNote: "" },
    { id: "r-202", number: "202", name: "Super Deluxe View", category: "Super Deluxe", baseTariff: 3600, hourly3Rate: 1499, hourly6Rate: 2299, status: "Available", housekeeper: "Mohan", maintenanceNote: "" },
    { id: "r-203", number: "203", name: "Super Deluxe Arch", category: "Super Deluxe", baseTariff: 3800, hourly3Rate: 1599, hourly6Rate: 2399, status: "Dirty", housekeeper: "Ramesh", maintenanceNote: "" },
    { id: "r-204", number: "204", name: "Super Deluxe Family", category: "Super Deluxe", baseTariff: 4200, hourly3Rate: 1799, hourly6Rate: 2699, status: "Maintenance", housekeeper: "Mohan", maintenanceNote: "AC filter service pending" },
    { id: "r-301", number: "301", name: "Heritage Maharaja Suite", category: "Heritage Suite", baseTariff: 6500, hourly3Rate: 2499, hourly6Rate: 3999, status: "Occupied", housekeeper: "Sunita", maintenanceNote: "" },
    { id: "r-302", number: "302", name: "Royal Pool Cottage", category: "Pool Cottage", baseTariff: 8500, hourly3Rate: 3499, hourly6Rate: 5499, status: "Available", housekeeper: "Sunita", maintenanceNote: "" },
  ];

  const reservations: HotelReservation[] = [
    {
      id: "res-1",
      bookingCode: "RH-1001",
      roomId: "r-102",
      roomNumber: "102",
      guestName: "Rajesh & Sunita Agarwal",
      phone: "9810112233",
      nationality: "Indian",
      idType: "Aadhaar",
      idNumber: "XXXX-XXXX-4821",
      guestGstin: "",
      stayType: "Nightly",
      checkIn: yesterday,
      checkOut: day2,
      nights: 3,
      nightlyRate: 2400,
      source: "Wedding Group",
      status: "Checked In",
      advancePaid: 4000,
      extraCharges: [
        { id: "fc-1", label: "Extra Bed (1 night)", amount: 800, date: today },
      ],
      groupName: "Agarwal Wedding",
      agentName: "",
      agentCommissionPct: 0,
      agentPaid: false,
      createdAt: `${yesterday}T08:00:00.000Z`,
    },
    {
      id: "res-2",
      bookingCode: "RH-1002",
      roomId: "r-201",
      roomNumber: "201",
      guestName: "David Miller",
      phone: "9820012345",
      nationality: "Foreign",
      idType: "Passport",
      idNumber: "UK-P8849201",
      guestGstin: "",
      stayType: "Nightly",
      checkIn: today,
      checkOut: day3,
      nights: 3,
      nightlyRate: 3600,
      source: "Booking.com",
      status: "Checked In",
      advancePaid: 12096,
      extraCharges: [],
      groupName: "",
      agentName: "",
      agentCommissionPct: 0,
      agentPaid: false,
      createdAt: `${today}T06:00:00.000Z`,
    },
    {
      id: "res-3",
      bookingCode: "RH-1003",
      roomId: "r-301",
      roomNumber: "301",
      guestName: "Vikram Malhotra",
      phone: "9876543210",
      nationality: "Indian",
      idType: "Aadhaar",
      idNumber: "XXXX-XXXX-9104",
      guestGstin: "07AAACM1122K1Z9",
      stayType: "Nightly",
      checkIn: yesterday,
      checkOut: tomorrow,
      nights: 2,
      nightlyRate: 6500,
      source: "Direct WhatsApp",
      status: "Checked In",
      advancePaid: 11800,
      extraCharges: [
        { id: "fc-2", label: "Airport Pickup Cab", amount: 1200, date: yesterday },
        { id: "fc-3", label: "Extra Bed", amount: 800, date: today },
      ],
      groupName: "",
      agentName: "",
      agentCommissionPct: 0,
      agentPaid: false,
      createdAt: `${yesterday}T09:30:00.000Z`,
    },
    {
      id: "res-4",
      bookingCode: "RH-1004",
      roomId: "r-104",
      roomNumber: "104",
      guestName: "Priya & Rohan Kapoor",
      phone: "9830334455",
      nationality: "Indian",
      idType: "Driving License",
      idNumber: "DL04-2022-7712",
      guestGstin: "",
      stayType: "Nightly",
      checkIn: today,
      checkOut: day2,
      nights: 2,
      nightlyRate: 2600,
      source: "Agent / Driver",
      status: "Reserved",
      advancePaid: 2000,
      extraCharges: [],
      groupName: "",
      agentName: "Raju Cab Travels",
      agentCommissionPct: 10,
      agentPaid: false,
      createdAt: `${today}T05:15:00.000Z`,
    },
    {
      id: "res-5",
      bookingCode: "RH-1005",
      roomId: "r-203",
      roomNumber: "203",
      guestName: "Ananya Verma",
      phone: "9840445566",
      nationality: "Indian",
      idType: "Aadhaar",
      idNumber: "XXXX-XXXX-6632",
      guestGstin: "",
      stayType: "Nightly",
      checkIn: getIstDate(-2),
      checkOut: today,
      nights: 2,
      nightlyRate: 3800,
      source: "Direct Website",
      status: "Checked Out",
      advancePaid: 8512,
      extraCharges: [],
      groupName: "",
      agentName: "",
      agentCommissionPct: 0,
      agentPaid: false,
      createdAt: `${getIstDate(-2)}T10:00:00.000Z`,
    },
  ];

  const lostFound: LostFoundItem[] = [
    {
      id: "lf-1",
      roomNumber: "203",
      guestName: "Ananya Verma",
      phone: "9840445566",
      itemDesc: "iPhone 15 MagSafe Charger (White)",
      foundDate: today,
      status: "Found",
    },
    {
      id: "lf-2",
      roomNumber: "101",
      guestName: "Sandeep Jain",
      phone: "9899112233",
      itemDesc: "Ray-Ban Aviator Sunglasses",
      foundDate: yesterday,
      status: "Returned",
    },
  ];

  return {
    settings,
    rooms,
    reservations,
    lostFound,
    privateReviews: [],
  };
}

export const DEFAULT_HOTEL_STATE: HotelAppState = buildDefaultHotelState();

interface HotelContextValue {
  hotel: HotelAppState;
  hotelHydrated: boolean;
  createReservation: (input: {
    roomId: string;
    guestName: string;
    phone: string;
    nationality: "Indian" | "Foreign";
    idType: "Aadhaar" | "Passport" | "Driving License";
    idNumber: string;
    guestGstin: string;
    stayType: StayType;
    checkIn: string;
    checkOut: string;
    nightlyRate: number;
    source: BookingSource;
    advancePaid: number;
    status?: HotelReservation["status"];
    groupName?: string;
    agentName?: string;
    agentCommissionPct?: number;
  }) => HotelReservation | null;
  createGroupBlock: (input: {
    groupName: string;
    hostName: string;
    phone: string;
    roomIds: string[];
    checkIn: string;
    checkOut: string;
    discountPct: number;
    totalAdvance: number;
  }) => number;
  updateReservationStatus: (
    id: string,
    status: HotelReservation["status"]
  ) => void;
  addFolioCharge: (reservationId: string, label: string, amount: number) => void;
  collectBalance: (reservationId: string) => void;
  updateRoomStatus: (roomId: string, status: RoomStatus) => void;
  updateRoomMaintenance: (roomId: string, note: string) => void;
  markAgentPaid: (reservationId: string) => void;
  addLostFound: (item: Omit<LostFoundItem, "id" | "status">) => void;
  markLostFoundReturned: (id: string) => void;
  submitHotelPrivateReview: (fb: Omit<HotelReviewFeedback, "id" | "at">) => void;
  updateHotelSettings: (patch: Partial<HotelSettings>) => void;
  resetHotelDemo: () => void;
}

const HotelContext = createContext<HotelContextValue | null>(null);

export function HotelStoreProvider({ children }: { children: React.ReactNode }) {
  const { auth } = useAppStore();
  const [hotel, setHotel] = useState<HotelAppState>(DEFAULT_HOTEL_STATE);
  const [hotelHydrated, setHotelHydrated] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HOTEL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<HotelAppState>;
        setHotel((prev) => ({
          ...prev,
          ...parsed,
          settings: { ...prev.settings, ...(parsed.settings || {}) },
          rooms: Array.isArray(parsed.rooms) && parsed.rooms.length > 0 ? parsed.rooms : prev.rooms,
          reservations: Array.isArray(parsed.reservations) ? parsed.reservations : prev.reservations,
          lostFound: Array.isArray(parsed.lostFound) ? parsed.lostFound : prev.lostFound,
          privateReviews: Array.isArray(parsed.privateReviews) ? parsed.privateReviews : prev.privateReviews,
        }));
      }
    } catch {
      // keep defaults
    } finally {
      setHotelHydrated(true);
    }
  }, []);

  // Optional Supabase load
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb || !auth.workspaceId || auth.cloudStatus !== "connected") return;
    sb.from("hotel_workspaces")
      .select("data")
      .eq("workspace_id", auth.workspaceId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data?.data) {
          setHotel((prev) => ({ ...prev, ...(data.data as Partial<HotelAppState>) }));
        }
      });
  }, [auth.workspaceId, auth.cloudStatus]);

  // Persist to localStorage + optional Supabase
  useEffect(() => {
    if (!hotelHydrated) return;
    try {
      window.localStorage.setItem(HOTEL_STORAGE_KEY, JSON.stringify(hotel));
    } catch {
      // ignore
    }
    const sb = getSupabaseClient();
    if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
      void sb
        .from("hotel_workspaces")
        .upsert({
          workspace_id: auth.workspaceId,
          data: hotel,
          updated_at: new Date().toISOString(),
        })
        .then(() => undefined);
    }
  }, [hotel, hotelHydrated, auth.workspaceId, auth.cloudStatus]);

  // Cross-tab instant sync (so /book-room and /folio/[id] sync live with /hotel-app!)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === HOTEL_STORAGE_KEY && e.newValue) {
        try {
          setHotel(JSON.parse(e.newValue) as HotelAppState);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const createReservation = useCallback(
    (input: {
      roomId: string;
      guestName: string;
      phone: string;
      nationality: "Indian" | "Foreign";
      idType: "Aadhaar" | "Passport" | "Driving License";
      idNumber: string;
      guestGstin: string;
      stayType: StayType;
      checkIn: string;
      checkOut: string;
      nightlyRate: number;
      source: BookingSource;
      advancePaid: number;
      status?: HotelReservation["status"];
      groupName?: string;
      agentName?: string;
      agentCommissionPct?: number;
    }): HotelReservation | null => {
      const room = hotel.rooms.find((r) => r.id === input.roomId) || hotel.rooms[0];
      if (!room) return null;
      const nights = calcNights(input.checkIn, input.checkOut, input.stayType);
      const status = input.status || "Reserved";
      const created: HotelReservation = {
        id: uid("res"),
        bookingCode: `RH-${1001 + hotel.reservations.length}`,
        roomId: room.id,
        roomNumber: room.number,
        guestName: input.guestName.trim(),
        phone: input.phone.trim(),
        nationality: input.nationality,
        idType: input.idType,
        idNumber: input.idNumber.trim() || "Pending",
        guestGstin: input.guestGstin.trim().toUpperCase(),
        stayType: input.stayType,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        nights,
        nightlyRate: Math.max(0, Number(input.nightlyRate) || room.baseTariff),
        source: input.source,
        status,
        advancePaid: Math.max(0, Number(input.advancePaid) || 0),
        extraCharges: [],
        groupName: (input.groupName || "").trim(),
        agentName: (input.agentName || "").trim(),
        agentCommissionPct: Math.max(0, Number(input.agentCommissionPct) || 0),
        agentPaid: false,
        createdAt: new Date().toISOString(),
      };
      setHotel((prev) => ({
        ...prev,
        reservations: [created, ...prev.reservations],
        rooms:
          status === "Checked In"
            ? prev.rooms.map((r) => (r.id === room.id ? { ...r, status: "Occupied" } : r))
            : prev.rooms,
      }));
      return created;
    },
    [hotel.rooms, hotel.reservations.length]
  );

  const createGroupBlock = useCallback(
    (input: {
      groupName: string;
      hostName: string;
      phone: string;
      roomIds: string[];
      checkIn: string;
      checkOut: string;
      discountPct: number;
      totalAdvance: number;
    }): number => {
      if (input.roomIds.length === 0) return 0;
      const mult = getSeasonMultiplier(hotel.settings.rateSeason);
      const discMult = 1 - Math.max(0, Math.min(40, input.discountPct)) / 100;
      const perRoomAdv = Math.round(
        Math.max(0, input.totalAdvance) / input.roomIds.length
      );
      const nights = calcNights(input.checkIn, input.checkOut, "Nightly");
      const now = new Date().toISOString();

      const created: HotelReservation[] = [];
      input.roomIds.forEach((rid, idx) => {
        const room = hotel.rooms.find((r) => r.id === rid);
        if (!room) return;
        created.push({
          id: uid(`grp${idx}`),
          bookingCode: `RH-${1001 + hotel.reservations.length + idx}`,
          roomId: room.id,
          roomNumber: room.number,
          guestName: input.hostName.trim(),
          phone: input.phone.trim(),
          nationality: "Indian",
          idType: "Aadhaar",
          idNumber: "Group KYC",
          guestGstin: "",
          stayType: "Nightly",
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          nights,
          nightlyRate: Math.round(room.baseTariff * mult * discMult),
          source: "Wedding Group",
          status: "Reserved",
          advancePaid: perRoomAdv,
          extraCharges: [],
          groupName: input.groupName.trim(),
          agentName: "",
          agentCommissionPct: 0,
          agentPaid: false,
          createdAt: now,
        });
      });

      setHotel((prev) => ({
        ...prev,
        reservations: [...created, ...prev.reservations],
      }));
      return created.length;
    },
    [hotel.rooms, hotel.reservations.length, hotel.settings.rateSeason]
  );

  const updateReservationStatus = useCallback(
    (id: string, status: HotelReservation["status"]) => {
      setHotel((prev) => {
        const target = prev.reservations.find((r) => r.id === id);
        return {
          ...prev,
          reservations: prev.reservations.map((r) =>
            r.id === id ? { ...r, status } : r
          ),
          rooms: target
            ? prev.rooms.map((rm) => {
                if (rm.id !== target.roomId) return rm;
                if (status === "Checked In") return { ...rm, status: "Occupied" };
                if (status === "Checked Out") return { ...rm, status: "Dirty" };
                return rm;
              })
            : prev.rooms,
        };
      });
    },
    []
  );

  const addFolioCharge = useCallback(
    (reservationId: string, label: string, amount: number) => {
      setHotel((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) =>
          r.id === reservationId
            ? {
                ...r,
                extraCharges: [
                  ...r.extraCharges,
                  { id: uid("fc"), label, amount, date: getIstDate(0) },
                ],
              }
            : r
        ),
      }));
    },
    []
  );

  const collectBalance = useCallback((reservationId: string) => {
    setHotel((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) => {
        if (r.id !== reservationId) return r;
        const { grandTotal } = computeFolioTotals(r);
        return { ...r, advancePaid: grandTotal };
      }),
    }));
  }, []);

  const updateRoomStatus = useCallback((roomId: string, status: RoomStatus) => {
    setHotel((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, status } : r)),
    }));
  }, []);

  const updateRoomMaintenance = useCallback((roomId: string, note: string) => {
    setHotel((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId ? { ...r, maintenanceNote: note, status: note ? "Maintenance" : "Available" } : r
      ),
    }));
  }, []);

  const markAgentPaid = useCallback((reservationId: string) => {
    setHotel((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.id === reservationId ? { ...r, agentPaid: true } : r
      ),
    }));
  }, []);

  const addLostFound = useCallback((item: Omit<LostFoundItem, "id" | "status">) => {
    setHotel((prev) => ({
      ...prev,
      lostFound: [{ ...item, id: uid("lf"), status: "Found" }, ...prev.lostFound],
    }));
  }, []);

  const markLostFoundReturned = useCallback((id: string) => {
    setHotel((prev) => ({
      ...prev,
      lostFound: prev.lostFound.map((l) =>
        l.id === id ? { ...l, status: "Returned" } : l
      ),
    }));
  }, []);

  const submitHotelPrivateReview = useCallback(
    (fb: Omit<HotelReviewFeedback, "id" | "at">) => {
      setHotel((prev) => ({
        ...prev,
        privateReviews: [
          { ...fb, id: uid("hrv"), at: new Date().toISOString() },
          ...prev.privateReviews,
        ],
      }));
    },
    []
  );

  const updateHotelSettings = useCallback((patch: Partial<HotelSettings>) => {
    setHotel((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const resetHotelDemo = useCallback(() => {
    setHotel(buildDefaultHotelState());
    try {
      window.localStorage.removeItem(HOTEL_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <HotelContext.Provider
      value={{
        hotel,
        hotelHydrated,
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
        submitHotelPrivateReview,
        updateHotelSettings,
        resetHotelDemo,
      }}
    >
      {children}
    </HotelContext.Provider>
  );
}

export function useHotelStore(): HotelContextValue {
  const ctx = useContext(HotelContext);
  if (!ctx) throw new Error("useHotelStore must be used inside HotelStoreProvider");
  return ctx;
}
