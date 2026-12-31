"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, Printer } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getSupabaseClient } from "@/lib/supabase";
import { formatDateTime, formatINR } from "@/lib/helpers";
import type { Quotation, QuoteItem } from "@/lib/types";

function mapDbQuote(row: Record<string, unknown>): Quotation {
  return {
    id: String(row.id),
    quoteNumber: String(row.quote_number || ""),
    leadId: String(row.lead_id || ""),
    customerName: String(row.customer_name || ""),
    customerCompany: String(row.customer_company || ""),
    customerPhone: String(row.customer_phone || ""),
    items: Array.isArray(row.items) ? (row.items as QuoteItem[]) : [],
    gstPercent: Number(row.gst_percent) ?? 18,
    status: (row.status as Quotation["status"]) || "Sent",
    views: Number(row.views) || 0,
    lastViewedAt: row.last_viewed_at ? String(row.last_viewed_at) : null,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export function QuotePublicClient({ id }: { id: string }) {
  const { state, hydrated, recordQuoteView, approveQuotation } = useAppStore();
  const recordedRef = useRef(false);
  const [cloudQuote, setCloudQuote] = useState<Quotation | null>(null);
  const [checkedCloud, setCheckedCloud] = useState(false);

  useEffect(() => {
    if (!hydrated || recordedRef.current) return;
    recordedRef.current = true;

    const sb = getSupabaseClient();
    if (sb) {
      sb.rpc("get_and_track_quotation", { p_quote_id: id }).then(({ data, error }) => {
        if (!error && data && typeof data === "object") {
          setCloudQuote(mapDbQuote(data as Record<string, unknown>));
        } else {
          recordQuoteView(id);
        }
        setCheckedCloud(true);
      });
    } else {
      recordQuoteView(id);
      setCheckedCloud(true);
    }
  }, [hydrated, id, recordQuoteView]);

  const quote = cloudQuote || state.quotations.find((q) => q.id === id);

  if (!checkedCloud && !quote) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading quotation...
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Quotation not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This demo quotation may have been reset or exists in another browser session.
        </p>
        <Link href="/app" className="brand-bg mt-5 rounded-xl px-5 py-2.5 text-sm font-semibold text-white">
          Open CRM Workspace
        </Link>
      </div>
    );
  }

  const subtotal = quote.items.reduce((s, i) => s + i.qty * i.rate, 0);
  const gstAmt = Math.round((subtotal * quote.gstPercent) / 100);
  const grandTotal = subtotal + gstAmt;

  const handleApprove = async () => {
    if (cloudQuote) {
      const sb = getSupabaseClient();
      if (sb) {
        const { data } = await sb.rpc("approve_public_quotation", { p_quote_id: id });
        if (data && typeof data === "object") {
          setCloudQuote(mapDbQuote(data as Record<string, unknown>));
          return;
        }
      }
    }
    approveQuotation(quote.id);
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="no-print mx-auto mb-4 flex max-w-3xl flex-wrap items-center justify-between gap-2">
        <Link href="/app" className="text-xs font-semibold text-slate-600 hover:text-slate-900">
          ← Back to CRM
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800">
            <Eye className="h-3.5 w-3.5" /> View Logged Live ({quote.views})
          </span>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      <div className="print-container mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 shadow-xl sm:p-12">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white">
                {state.brand.brandName.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-xl font-extrabold text-slate-950">{state.brand.brandName}</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Operated by {state.brand.legalEntity} · {state.brand.supportPhone}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Quotation</p>
            <p className="text-lg font-extrabold text-slate-950">#{quote.quoteNumber}</p>
            <p className="text-xs text-slate-500">{formatDateTime(quote.createdAt)}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Prepared For</p>
          <p className="mt-1 text-lg font-bold text-slate-900">{quote.customerName}</p>
          <p className="text-sm text-slate-600">
            {quote.customerCompany} · {quote.customerPhone}
          </p>
        </div>

        <div className="mt-8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="pb-3">Description</th>
                <th className="pb-3 text-right">Qty</th>
                <th className="pb-3 text-right">Rate</th>
                <th className="pb-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quote.items.map((it, idx) => (
                <tr key={idx}>
                  <td className="py-3.5 font-medium text-slate-900">{it.desc}</td>
                  <td className="py-3.5 text-right text-slate-600">{it.qty}</td>
                  <td className="py-3.5 text-right text-slate-600">{formatINR(it.rate)}</td>
                  <td className="py-3.5 text-right font-semibold text-slate-900">
                    {formatINR(it.qty * it.rate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-5">
          <div className="w-full max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST ({quote.gstPercent}%)</span>
              <span>{formatINR(gstAmt)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-extrabold text-slate-950">
              <span>Total</span>
              <span>{formatINR(grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className="no-print mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row">
          {quote.status === "Approved" ? (
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
              <CheckCircle2 className="h-5 w-5" /> Quotation Approved! Seller notified inside CRM.
            </div>
          ) : (
            <>
              <div>
                <p className="text-sm font-bold text-slate-900">Ready to proceed?</p>
                <p className="text-xs text-slate-600">
                  Approve in one click to notify the sales team instantly.
                </p>
              </div>
              <button
                onClick={handleApprove}
                className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-700"
              >
                Approve Quotation ✓
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
