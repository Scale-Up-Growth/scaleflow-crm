"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { formatINR } from "@/lib/helpers";
import type { Lead, QuoteItem } from "@/lib/types";

export function QuoteModal({
  open,
  onClose,
  leads,
  defaultLeadId,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  leads: Lead[];
  defaultLeadId?: string;
  onCreate: (data: {
    leadId: string;
    customerName: string;
    customerCompany: string;
    customerPhone: string;
    items: QuoteItem[];
    gstPercent: number;
  }) => void;
}) {
  const [leadId, setLeadId] = useState("");
  const [gstPercent, setGstPercent] = useState(18);
  const [items, setItems] = useState<QuoteItem[]>([
    { desc: "Software / Service Package", qty: 1, rate: 25000 },
  ]);

  useEffect(() => {
    if (!open) return;
    const match = leads.find((l) => l.id === defaultLeadId) || leads[0];
    if (match) {
      setLeadId(match.id);
      setItems([
        {
          desc: match.company
            ? `Proposal for ${match.company}`
            : "Software / Service Package",
          qty: 1,
          rate: match.value || 25000,
        },
      ]);
      setGstPercent(18);
    }
  }, [open, defaultLeadId, leads]);

  if (!open) return null;

  const selectedLead = leads.find((l) => l.id === leadId) || leads[0];
  const subtotal = items.reduce((sum, it) => sum + it.qty * it.rate, 0);
  const gstAmt = Math.round((subtotal * gstPercent) / 100);
  const total = subtotal + gstAmt;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    onCreate({
      leadId: selectedLead.id,
      customerName: selectedLead.name,
      customerCompany: selectedLead.company || selectedLead.city,
      customerPhone: selectedLead.phone,
      items: items.filter((i) => i.desc.trim()),
      gstPercent,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-xl font-extrabold text-slate-950">Create Live Trackable Quotation</h3>
        <p className="mt-1 text-xs text-slate-500">
          Generates a GST PDF plus a live link that tracks buyer opens and 1-tap approval.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Select Lead</label>
              <select
                value={leadId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setLeadId(nextId);
                  const found = leads.find((l) => l.id === nextId);
                  if (found && items.length === 1) {
                    setItems([
                      {
                        desc: found.company
                          ? `Proposal for ${found.company}`
                          : "Software / Service Package",
                        qty: 1,
                        rate: found.value || items[0].rate,
                      },
                    ]);
                  }
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              >
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} {l.company ? `— ${l.company}` : ""} ({formatINR(l.value)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">GST %</label>
              <select
                value={gstPercent}
                onChange={(e) => setGstPercent(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              >
                <option value={0}>0% (Exempt)</option>
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">Line Items</label>
              <button
                type="button"
                onClick={() => setItems([...items, { desc: "", qty: 1, rate: 0 }])}
                className="brand-text inline-flex items-center gap-1 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" /> Add Item
              </button>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  required
                  value={it.desc}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], desc: e.target.value };
                    setItems(next);
                  }}
                  placeholder="Item / Service description"
                  className="col-span-6 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={it.qty}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], qty: Number(e.target.value) || 1 };
                    setItems(next);
                  }}
                  className="col-span-2 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={it.rate}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], rate: Number(e.target.value) || 0 };
                    setItems(next);
                  }}
                  className="col-span-3 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => items.length > 1 && setItems(items.filter((_, i) => i !== idx))}
                  className="col-span-1 flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-50 p-4 text-right text-sm">
            <p className="text-slate-600">Subtotal: {formatINR(subtotal)}</p>
            <p className="text-slate-600">
              GST ({gstPercent}%): {formatINR(gstAmt)}
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-950">Grand Total: {formatINR(total)}</p>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="brand-bg rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            >
              Generate Live Quotation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
