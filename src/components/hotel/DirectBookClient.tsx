"use client";

import { useState } from "react";
import Link from "next/link";
import { BedDouble, CheckCircle2, ShieldCheck } from "lucide-react";
import { getIstDate } from "@/lib/attendance-store";
import {
  calcNights,
  getEffectiveRoomRate,
  getIndianHotelGstPercent,
  useHotelStore,
} from "@/lib/hotel-store";
import type { RoomCategory, StayType } from "@/lib/hotel-types";

const CATEGORIES: RoomCategory[] = [
  "Deluxe",
  "Super Deluxe",
  "Heritage Suite",
  "Pool Cottage",
];

export function DirectBookClient() {
  const { hotel, createReservation } = useHotelStore();
  const [cat, setCat] = useState<RoomCategory>("Deluxe");
  const [stayType, setStayType] = useState<StayType>("Nightly");
  const [checkIn, setCheckIn] = useState(() => getIstDate(0));
  const [checkOut, setCheckOut] = useState(() => getIstDate(2));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);
  const [confirmedRoom, setConfirmedRoom] = useState("");

  const sampleRoom =
    hotel.rooms.find((r) => r.category === cat && r.status === "Available") ||
    hotel.rooms.find((r) => r.category === cat) ||
    hotel.rooms[0];

  const rate = sampleRoom
    ? getEffectiveRoomRate(sampleRoom, stayType, hotel.settings.rateSeason)
    : 2400;
  const nights = calcNights(checkIn, checkOut, stayType);
  const sub = rate * nights;
  const gstPct = getIndianHotelGstPercent(rate);
  const total = sub + Math.round((sub * gstPct) / 100);

  if (confirmedCode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <CheckCircle2 className="h-14 w-14 text-emerald-400" />
        <h1 className="mt-4 text-2xl font-extrabold">Booking Confirmed!</h1>
        <p className="mt-2 text-sm text-slate-300">
          Confirmation <strong>{confirmedCode}</strong> · Room <strong>{confirmedRoom}</strong> ({hotel.settings.propertyName}).
        </p>
        <p className="mt-1 text-xs text-emerald-300">
          0% Commission Direct Booking — instant sync to Reception PMS!
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setConfirmedCode(null)}
            className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            Book Another Room
          </button>
          <Link href="/hotel-app" className="brand-bg rounded-xl px-5 py-2.5 text-sm font-bold text-white">
            View in Hotel PMS
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-gradient-to-br from-indigo-700 to-slate-950 p-6 text-white">
          <div className="flex items-center gap-2">
            <BedDouble className="h-6 w-6 text-emerald-300" />
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase">
              0% Commission Direct Booking
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold">{hotel.settings.propertyName}</h1>
          <p className="mt-0.5 text-xs text-slate-200">{hotel.settings.city} · Best Direct Rate Guarantee</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !sampleRoom) return;
            const res = createReservation({
              roomId: sampleRoom.id,
              guestName: name.trim(),
              phone: phone.trim(),
              nationality: "Indian",
              idType: "Aadhaar",
              idNumber: "Pending at Desk",
              guestGstin: "",
              stayType,
              checkIn,
              checkOut,
              nightlyRate: rate,
              source: "Direct Website",
              advancePaid: 0,
              status: "Reserved",
            });
            if (res) {
              setConfirmedCode(res.bookingCode);
              setConfirmedRoom(res.roomNumber);
            }
          }}
          className="space-y-4 p-6 text-xs"
        >
          <div>
            <label className="mb-1.5 block font-bold uppercase text-slate-500">Choose Room Type</label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((c) => {
                const rm = hotel.rooms.find((r) => r.category === c);
                const rPrice = rm ? getEffectiveRoomRate(rm, stayType, hotel.settings.rateSeason) : 0;
                return (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setCat(c)}
                    className={`rounded-xl border p-3 text-left transition ${
                      cat === c
                        ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <p className="font-extrabold">{c}</p>
                    <p className="mt-0.5 text-indigo-700 font-bold">₹{rPrice.toLocaleString("en-IN")}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="inline-flex w-full rounded-xl bg-slate-100 p-1 text-xs font-bold">
            {(["Nightly", "Hourly (3h)", "Hourly (6h)"] as StayType[]).map((st) => (
              <button
                type="button"
                key={st}
                onClick={() => setStayType(st)}
                className={`flex-1 rounded-lg py-2 ${
                  stayType === st ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-bold text-slate-500">Check-In</label>
              <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-500">Check-Out</label>
              <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            </div>
          </div>

          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name *" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-semibold" />
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp Number *" className="w-full rounded-xl border border-slate-200 px-3 py-2.5" />

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex justify-between">
              <span>{cat} × {nights} ({stayType})</span>
              <span className="font-bold">₹{sub.toLocaleString("en-IN")}</span>
            </div>
            <div className="mt-1 flex justify-between text-slate-600">
              <span>GST ({gstPct}% Indian Hotel Slab)</span>
              <span>₹{Math.round((sub * gstPct) / 100).toLocaleString("en-IN")}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t border-emerald-200 pt-2 text-base font-extrabold text-emerald-900">
              <span>Pay at Hotel / Direct</span>
              <span>₹{total.toLocaleString("en-IN")}</span>
            </div>
          </div>

          <button type="submit" className="brand-bg w-full rounded-xl py-3.5 text-sm font-extrabold text-white shadow-lg">
            Confirm Direct Booking →
          </button>
          <p className="flex items-center justify-center gap-1 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Instant confirmation · Pay zero OTA fees
          </p>
        </form>
      </div>
    </div>
  );
}
