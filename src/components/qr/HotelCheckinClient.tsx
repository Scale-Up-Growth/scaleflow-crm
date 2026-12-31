"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, Building2, CheckCircle2, LogOut } from "lucide-react";
import { useQrStore } from "@/lib/qr-store";

export function HotelCheckinClient({ code }: { code: string }) {
  const searchParams = useSearchParams();
  const roomParam = searchParams.get("room") || "";
  const { addHotelBooking, addHotelRequest } = useQrStore();

  const [mode, setMode] = useState<"checkin" | "room">(roomParam ? "room" : "checkin");
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [roomNo, setRoomNo] = useState(roomParam || "204");
  const [idType, setIdType] = useState<"Aadhaar" | "Passport" | "Driving License">("Aadhaar");
  const [idLast4, setIdLast4] = useState("");
  const [reqText, setReqText] = useState("");
  const [doneMsg, setDoneMsg] = useState("");

  const handleSelfCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    addHotelBooking({
      guestName: guestName.trim(),
      phone: phone.trim(),
      roomNo: roomNo.trim() || "TBD",
      checkInDate: new Date().toISOString().slice(0, 10),
      checkOutDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      guestsCount: 2,
      idType,
      idLast4: idLast4.trim() || "0000",
      status: "Checked In",
    });
    setDoneMsg(`Welcome ${guestName}! Digital check-in completed for Room ${roomNo}. Front desk notified.`);
  };

  const sendRoomService = (text: string, isCheckout = false) => {
    addHotelRequest(roomNo, text, isCheckout);
    setDoneMsg(
      isCheckout
        ? `Express Check-Out requested for Room ${roomNo}! Front desk is preparing your GST bill.`
        : `Request sent from Room ${roomNo}: "${text}". Our team is on the way!`
    );
  };

  return (
    <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <span className="brand-bg flex h-10 w-10 items-center justify-center rounded-xl text-white">
            <Building2 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold text-slate-950">Smart Hotel Desk</h1>
            <p className="text-[11px] font-medium text-slate-500">
              {code.replace(/-/g, " ").toUpperCase()} {roomParam ? `· Room ${roomParam}` : ""}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button
            onClick={() => {
              setMode("checkin");
              setDoneMsg("");
            }}
            className={`rounded-lg py-2 ${mode === "checkin" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}
          >
            Self Check-In
          </button>
          <button
            onClick={() => {
              setMode("room");
              setDoneMsg("");
            }}
            className={`rounded-lg py-2 ${mode === "room" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}
          >
            Room Service / Out
          </button>
        </div>

        {doneMsg ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <p className="mt-3 text-sm font-bold text-slate-900">{doneMsg}</p>
            <button
              onClick={() => setDoneMsg("")}
              className="brand-bg mt-5 rounded-xl px-5 py-2.5 text-xs font-semibold text-white"
            >
              Done
            </button>
          </div>
        ) : mode === "checkin" ? (
          <form onSubmit={handleSelfCheckIn} className="mt-5 space-y-3 text-sm">
            <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Guest Full Name *" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp Number *" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            <div className="grid grid-cols-2 gap-3">
              <input value={roomNo} onChange={(e) => setRoomNo(e.target.value)} placeholder="Room #" className="rounded-xl border border-slate-200 px-3.5 py-2.5" />
              <select value={idType} onChange={(e) => setIdType(e.target.value as "Aadhaar" | "Passport" | "Driving License")} className="rounded-xl border border-slate-200 px-3 py-2.5">
                <option>Aadhaar</option>
                <option>Passport</option>
                <option>Driving License</option>
              </select>
            </div>
            <input required value={idLast4} onChange={(e) => setIdLast4(e.target.value)} placeholder="ID Last 4 Digits (e.g. 4829) *" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            <button type="submit" className="brand-bg w-full rounded-xl py-3 font-bold text-white shadow-lg">
              Complete Express Check-In ✓
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-3">
            <input value={roomNo} onChange={(e) => setRoomNo(e.target.value)} placeholder="Room Number" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-center text-sm font-bold" />
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              {["Extra Towels", "Room Cleaning", "Drinking Water", "Late Check-Out"].map((item) => (
                <button
                  key={item}
                  onClick={() => sendRoomService(item)}
                  className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-3 hover:border-indigo-400 hover:bg-indigo-50"
                >
                  <Bell className="h-3.5 w-3.5 text-indigo-600" /> {item}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={reqText} onChange={(e) => setReqText(e.target.value)} placeholder="Custom request..." className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <button
                onClick={() => reqText.trim() && sendRoomService(reqText.trim())}
                className="brand-bg rounded-xl px-4 py-2 text-xs font-bold text-white"
              >
                Send
              </button>
            </div>
            <button
              onClick={() => sendRoomService("Express Guest Check-Out Requested", true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-950 py-3 text-xs font-bold text-white"
            >
              <LogOut className="h-4 w-4" /> Request Express Check-Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
