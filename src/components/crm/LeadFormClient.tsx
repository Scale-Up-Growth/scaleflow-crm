"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getSupabaseClient } from "@/lib/supabase";

export function LeadFormClient() {
  const { state, addLead } = useAppStore();
  const searchParams = useSearchParams();
  const workspaceId = searchParams.get("w");

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [value, setValue] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    // If a specific workspace ID is in URL & Supabase is live, submit via safe RPC
    const sb = getSupabaseClient();
    if (workspaceId && sb) {
      const { data, error } = await sb.rpc("submit_public_lead", {
        p_workspace_id: workspaceId,
        p_name: name.trim(),
        p_company: company.trim(),
        p_phone: phone.trim(),
        p_city: city.trim(),
        p_value: Number(value) || 0,
        p_notes: notes.trim() || "Submitted via public smart lead form",
      });
      setSubmitting(false);

      if (!error && data && typeof data === "object") {
        const res = data as { added?: boolean; duplicate?: boolean; duplicate_assignee?: string; assigned_to?: string };
        if (res.duplicate) {
          setResult(
            `Thanks! Your enquiry is already on file with ${res.duplicate_assignee || "our team"}. We will follow up shortly.`
          );
          return;
        }
        if (res.added) {
          setResult(
            `Enquiry received! Automatically assigned to ${res.assigned_to || "our sales team"} in the live cloud CRM.`
          );
          return;
        }
      }
    }

    const res = addLead({
      name: name.trim(),
      company: company.trim(),
      phone: phone.trim(),
      email: "",
      city: city.trim(),
      source: "Website Form",
      stage: "New Lead",
      value: Number(value) || 0,
      nextFollowUp: new Date().toISOString().slice(0, 16),
      notes: notes.trim() || "Submitted via public smart lead form",
    });
    setSubmitting(false);

    if (!res.added && res.duplicate) {
      setResult(
        `Thanks! We already have your enquiry on file with ${res.duplicate.assignedTo}. Our team will follow up shortly.`
      );
    } else {
      setResult(
        `Enquiry received! Automatically assigned to ${res.lead?.assignedTo} inside ${state.brand.brandName} CRM.`
      );
    }
  };

  return (
    <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
        <div className="flex items-center gap-2">
          <span className="brand-bg flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black text-white">
            {state.brand.brandName.slice(0, 1).toUpperCase()}
          </span>
          <span className="text-sm font-extrabold text-slate-900">{state.brand.brandName}</span>
        </div>

        {result ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-4 text-xl font-bold text-slate-950">Submitted!</h1>
            <p className="mt-2 text-sm text-slate-600">{result}</p>
            <div className="mt-6 flex flex-col gap-2">
              <Link
                href="/app"
                className="brand-bg rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              >
                See It Inside CRM →
              </Link>
              <button
                onClick={() => {
                  setResult(null);
                  setName("");
                  setPhone("");
                  setCompany("");
                  setCity("");
                  setValue("");
                  setNotes("");
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Submit another lead
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-950">Quick Enquiry Form</h1>
            <p className="mt-1 text-xs text-slate-500">
              Auto-routed straight to the sales team with duplicate protection.
            </p>
            <form onSubmit={handleSubmit} className="mt-5 space-y-3">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Full Name *"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="WhatsApp / Phone Number *"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Business Name"
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Estimated Budget (₹, optional)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="How can we help?"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={submitting}
                className="brand-bg w-full rounded-xl py-3 text-sm font-semibold text-white shadow-lg disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Send Enquiry"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
