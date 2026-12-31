"use client";

import Link from "next/link";
import { ArrowLeft, MessageCircle, Printer, Receipt, Star } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { useRestaurantStore } from "@/lib/restaurant-store";
import { QrCodeCanvas } from "@/components/qr/QrCodeCanvas";
import { formatDateTime } from "@/lib/helpers";

export function BillReceiptClient({ id }: { id: string }) {
  const { state } = useAppStore();
  const { rest } = useRestaurantStore();
  const bill = rest.bills.find((b) => b.id === id);

  if (!bill) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <Receipt className="h-12 w-12 text-indigo-400" />
        <h1 className="mt-4 text-2xl font-extrabold">Bill Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          This demo receipt may belong to another browser session.
        </p>
        <Link href="/restaurant-app" className="brand-bg mt-6 rounded-xl px-5 py-2.5 text-sm font-semibold text-white">
          Open Restaurant POS
        </Link>
      </div>
    );
  }

  const upiUri = `upi://pay?pa=${encodeURIComponent(rest.settings.upiId)}&pn=${encodeURIComponent(
    rest.settings.outletName
  )}&am=${bill.total}&cu=INR&tn=${encodeURIComponent(bill.billNumber)}`;
  const perPerson = bill.splitWays > 1 ? Math.ceil(bill.total / bill.splitWays) : bill.total;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-md">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/restaurant-app"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to POS
          </Link>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const msg = `Thank you for dining at *${rest.settings.outletName}*!\nBill: ${bill.billNumber}\nTotal: ₹${bill.total}\nView GST Bill:\n${window.location.href}`;
                const phone = bill.customerPhone.replace(/\D/g, "").slice(-10);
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
          <div className="bg-slate-950 p-6 text-center text-white">
            <h1 className="text-xl font-extrabold">{rest.settings.outletName}</h1>
            <p className="mt-0.5 text-[11px] text-slate-300">
              {state.brand.legalEntity} · GSTIN: {rest.settings.gstin}
            </p>
            <p className="mt-2 font-mono text-xs text-emerald-300">
              {bill.billNumber} · {bill.tableId} ({bill.orderType})
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400" suppressHydrationWarning>
              {formatDateTime(bill.createdAt)} · Guest: {bill.customerName}
            </p>
          </div>

          <div className="p-6 text-xs">
            <div className="space-y-2 border-b border-dashed border-slate-300 pb-4">
              {bill.items.map((it) => (
                <div key={it.key} className="flex justify-between gap-2">
                  <span>
                    <strong>{it.qty}×</strong> {it.name}
                    {it.tags.length > 0 ? ` (${it.tags.join(", ")})` : ""}
                  </span>
                  <span className="font-bold">₹{(it.price * it.qty).toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-bold">₹{bill.subtotal.toLocaleString("en-IN")}</span>
              </div>
              {bill.discountAmount > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Discount ({bill.discountPercent}%)</span>
                  <span className="font-bold">− ₹{bill.discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">GST ({bill.gstPercent}%)</span>
                <span className="font-bold">₹{bill.gstAmount.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-slate-200 pt-2 text-lg font-extrabold">
                <span>Grand Total</span>
                <span className="text-emerald-700">₹{bill.total.toLocaleString("en-IN")}</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Payment Mode: <strong>{bill.paymentMode}</strong>
                {bill.splitWays > 1
                  ? ` · Split ${bill.splitWays} ways (₹${perPerson}/person)`
                  : ""}
              </p>
            </div>

            {/* Exact-Amount Dynamic UPI QR */}
            <div className="mt-6 flex flex-col items-center rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 text-center">
              <p className="text-[11px] font-extrabold uppercase text-indigo-800">
                Scan to Pay Exact ₹{bill.total.toLocaleString("en-IN")} via UPI
              </p>
              <div className="mt-3">
                <QrCodeCanvas value={upiUri} size={150} />
              </div>
              <p className="mt-2 font-mono text-[10px] text-slate-500">
                {rest.settings.upiId} · Zero Gateway Fee
              </p>
            </div>

            {/* Review Shield Footer */}
            <div className="no-print mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
              <p className="flex items-center justify-center gap-1 text-xs font-extrabold text-amber-900">
                <Star className="h-4 w-4 text-amber-500" /> Enjoyed your meal?
              </p>
              <Link
                href="/review/demo-review"
                className="mt-2 inline-block rounded-xl bg-amber-500 px-4 py-2 text-[11px] font-bold text-white hover:bg-amber-600"
              >
                Rate Us on Google / Share Feedback →
              </Link>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
