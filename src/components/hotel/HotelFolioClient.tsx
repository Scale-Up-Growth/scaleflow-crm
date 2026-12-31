"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BedDouble, CheckCircle2, MessageCircle, Printer, Star } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { computeFolioTotals, useHotelStore } from "@/lib/hotel-store";
import { QrCodeCanvas } from "@/components/qr/QrCodeCanvas";

export function HotelFolioClient({ id }: { id: string }) {
  const { state } = useAppStore();
  const { hotel, submitHotelPrivateReview } = useHotelStore();
  const res = hotel.reservations.find((r) => r.id === id);

  // Built-in Bill-End Google Review Shield state
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sentFeedback, setSentFeedback] = useState(false);

  if (!res) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <BedDouble className="h-12 w-12 text-indigo-400" />
        <h1 className="mt-4 text-2xl font-extrabold">Hotel Folio Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          This reservation may belong to another browser session.
        </p>
        <Link href="/hotel-app" className="brand-bg mt-6 rounded-xl px-5 py-2.5 text-sm font-semibold text-white">
          Open Hotel PMS
        </Link>
      </div>
    );
  }

  const f = computeFolioTotals(res);
  const payAmount = f.balanceDue > 0 ? f.balanceDue : f.grandTotal;
  const upiUri = `upi://pay?pa=${encodeURIComponent(hotel.settings.upiId)}&pn=${encodeURIComponent(
    hotel.settings.propertyName
  )}&am=${payAmount}&cu=INR&tn=${encodeURIComponent(res.bookingCode)}`;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-xl">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/hotel-app"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Hotel PMS
          </Link>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const msg = `Namaste ${res.guestName} ji! Thank you for staying at *${hotel.settings.propertyName}*.\nFolio: ${res.bookingCode} | Total: ₹${f.grandTotal}\nView GST Invoice & Share Feedback:\n${window.location.href}`;
                const phone = res.phone.replace(/\D/g, "").slice(-10);
                window.open(
                  `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                  "_blank"
                );
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
            </button>
            <button
              onClick={() => window.print()}
              className="brand-bg inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-white"
            >
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </button>
          </div>
        </div>

        <article className="print-container overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
          <div className="bg-slate-950 p-6 text-white">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold">{hotel.settings.propertyName}</h1>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  {state.brand.legalEntity} · {hotel.settings.city}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                  GSTIN: {hotel.settings.gstin}
                </p>
              </div>
              <div className="text-right">
                <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase">
                  Tax Invoice
                </span>
                <p className="mt-1.5 font-mono text-xs font-bold text-emerald-300">
                  {res.bookingCode} · Rm {res.roomNumber}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5 p-6 text-xs">
            {/* Guest Details */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="font-semibold text-slate-500">Guest</p>
                <p className="mt-0.5 font-extrabold">{res.guestName}</p>
                {res.guestGstin && (
                  <p className="font-mono text-[10px] text-indigo-700">B2B GSTIN: {res.guestGstin}</p>
                )}
              </div>
              <div>
                <p className="font-semibold text-slate-500">Stay Details</p>
                <p className="mt-0.5 font-bold">{res.checkIn} → {res.checkOut}</p>
                <p className="text-[10px] text-slate-600">{res.stayType} · {res.nights} night(s)</p>
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2 border-b border-dashed border-slate-300 pb-4">
              <div className="flex justify-between">
                <span>
                  <strong>Room {res.roomNumber}</strong> ({res.nights} × ₹{res.nightlyRate.toLocaleString("en-IN")})
                </span>
                <span className="font-bold">₹{f.roomSubtotal.toLocaleString("en-IN")}</span>
              </div>
              {res.extraCharges.map((ec) => (
                <div key={ec.id} className="flex justify-between text-slate-700">
                  <span>{ec.label} ({ec.date})</span>
                  <span className="font-bold">₹{ec.amount.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>

            {/* GST Slab Breakdown */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Taxable Subtotal</span>
                <span className="font-bold">₹{f.subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>CGST ({f.gstPercent / 2}%)</span>
                <span>₹{f.cgst.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST ({f.gstPercent / 2}%)</span>
                <span>₹{f.sgst.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-slate-200 pt-2 text-lg font-extrabold">
                <span>Grand Total</span>
                <span>₹{f.grandTotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Advance Paid</span>
                <span>₹{f.advancePaid.toLocaleString("en-IN")}</span>
              </div>
              {f.balanceDue > 0 ? (
                <div className="flex justify-between rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-extrabold text-rose-700">
                  <span>Balance Payable</span>
                  <span>₹{f.balanceDue.toLocaleString("en-IN")}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Paid in Full ✓
                </div>
              )}
            </div>

            {/* Dynamic UPI QR */}
            {f.balanceDue > 0 && (
              <div className="flex flex-col items-center rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 text-center">
                <p className="text-[11px] font-extrabold uppercase text-indigo-800">
                  Scan to Pay Balance ₹{f.balanceDue.toLocaleString("en-IN")} via UPI
                </p>
                <div className="mt-3">
                  <QrCodeCanvas value={upiUri} size={140} />
                </div>
                <p className="mt-2 font-mono text-[10px] text-slate-500">
                  {hotel.settings.upiId} · 0% Gateway Fee
                </p>
              </div>
            )}

            {/* ⭐ Built-In Bill-End Google Review Shield */}
            <div className="no-print rounded-2xl border border-amber-300 bg-amber-50/80 p-5 text-center">
              <p className="text-sm font-extrabold text-amber-950">
                ⭐ How was your stay at {hotel.settings.propertyName}?
              </p>
              <p className="mt-0.5 text-[11px] text-amber-800">
                Tap a star — your feedback helps us serve you better!
              </p>

              <div className="mt-3 flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      setRating(st);
                      setSentFeedback(false);
                    }}
                    className={`rounded-xl p-2 transition ${
                      rating >= st
                        ? "bg-amber-400 text-white shadow"
                        : "bg-white text-slate-300 hover:text-amber-400"
                    }`}
                    aria-label={`Rate ${st} stars`}
                  >
                    <Star className="h-6 w-6 fill-current" />
                  </button>
                ))}
              </div>

              {rating >= 4 && (
                <div className="mt-4 rounded-xl border border-emerald-300 bg-white p-4">
                  <p className="text-xs font-extrabold text-emerald-800">
                    Thank you for the {rating}★ love! 🎉
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Please take 10 seconds to share this rating on Google Reviews:
                  </p>
                  <a
                    href={hotel.settings.googleReviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                  >
                    Post 5★ on Google Reviews →
                  </a>
                </div>
              )}

              {rating > 0 && rating <= 3 && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-white p-4 text-left">
                  {sentFeedback ? (
                    <p className="text-center text-xs font-bold text-emerald-700">
                      ✓ Sent privately to Hotel Management — thank you for helping us improve!
                    </p>
                  ) : (
                    <>
                      <p className="text-xs font-bold text-rose-800">
                        We&apos;re sorry we fell short. Share privately with our owner:
                      </p>
                      <textarea
                        rows={2}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Tell us what went wrong (AC, cleanliness, service)..."
                        className="mt-2 w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                      />
                      <button
                        onClick={() => {
                          submitHotelPrivateReview({
                            folioId: res.id,
                            guestName: res.guestName,
                            roomNumber: res.roomNumber,
                            rating,
                            comment: comment.trim() || `Rated ${rating}/5 stars`,
                          });
                          setSentFeedback(true);
                        }}
                        className="mt-2 w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white"
                      >
                        Send Privately to Owner
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
