"use client";

import Link from "next/link";
import { Calendar, CheckCircle2, MapPin, Printer, Ticket } from "lucide-react";
import { useQrStore } from "@/lib/qr-store";
import { QrCodeCanvas } from "./QrCodeCanvas";

export function PublicPassClient({ id }: { id: string }) {
  const { qr } = useQrStore();
  const pass = qr.passes.find((p) => p.id === id || p.code === id);
  const evt = pass ? qr.events.find((e) => e.id === pass.eventId) : undefined;

  if (!pass) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <Ticket className="h-12 w-12 text-indigo-400" />
        <h1 className="mt-4 text-2xl font-extrabold">Pass Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          This demo pass may have been deleted or belongs to another device session.
        </p>
        <Link href="/qr-app" className="brand-bg mt-6 rounded-xl px-5 py-2.5 text-sm font-semibold text-white">
          Open QR Workspace
        </Link>
      </div>
    );
  }

  const pending =
    pass.paymentStatus === "Unsettled"
      ? Math.max(0, (pass.totalAmount || 0) - (pass.advancePaid || 0))
      : 0;

  return (
    <div className="obsidian-grid flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="print-container w-full max-w-sm overflow-hidden rounded-3xl border border-white/15 bg-white text-slate-900 shadow-2xl">
        <div className="bg-gradient-to-br from-indigo-600 to-slate-950 p-6 text-white">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              {pass.tier} PASS
            </span>
            <span className="font-mono text-xs font-bold text-emerald-300">{pass.code}</span>
          </div>
          <h1 className="mt-4 text-2xl font-extrabold leading-tight">
            {evt?.name || "VIP Event Entry"}
          </h1>
          <div className="mt-3 space-y-1 text-xs text-slate-200">
            {evt?.date && (
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> {evt.date}
              </p>
            )}
            {evt?.venue && (
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> {evt.venue}
              </p>
            )}
          </div>
        </div>

        <div className="relative flex flex-col items-center px-6 py-7 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Guest</p>
          <p className="mt-1 text-xl font-extrabold text-slate-950">{pass.guestName}</p>
          <p className="mt-0.5 text-xs text-slate-600">
            Admits {pass.guestsCount} Guest(s) {pass.seatNote ? `· ${pass.seatNote}` : ""}
          </p>

          <div className="mt-5">
            <QrCodeCanvas value={pass.code} size={200} downloadName={`pass-${pass.code}`} />
          </div>

          {pending > 0 ? (
            <div className="mt-4 w-full rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-950">
              Advance Paid: ₹{(pass.advancePaid || 0).toLocaleString("en-IN")} ·{" "}
              <span className="text-rose-700">
                Balance Payable at Entry: ₹{pending.toLocaleString("en-IN")}
              </span>
            </div>
          ) : (pass.totalAmount || 0) > 0 ? (
            <div className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              Paid in Full ✓
            </div>
          ) : null}

          <div
            className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
              pass.status === "Checked In"
                ? "bg-emerald-50 text-emerald-700"
                : pass.status === "Checked Out"
                ? "bg-slate-100 text-slate-600"
                : "bg-indigo-50 text-indigo-700"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {pass.status === "Checked In"
              ? "Checked In ✓"
              : pass.status === "Checked Out"
              ? "Checked Out"
              : "Valid for Single Entry"}
          </div>

          <button
            onClick={() => window.print()}
            className="no-print mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save Ticket PDF
          </button>
        </div>
      </div>
    </div>
  );
}
