"use client";

import Link from "next/link";
import { ArrowLeft, FileText, MessageCircle, Printer } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { useHrmStore } from "@/lib/hrm-store";
import { formatShortDate } from "@/lib/helpers";

export function HrLetterClient({ id }: { id: string }) {
  const { state } = useAppStore();
  const { hrm } = useHrmStore();
  const letter = hrm.letters.find((l) => l.id === id);

  if (!letter) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <FileText className="h-12 w-12 text-indigo-400" />
        <h1 className="mt-4 text-2xl font-extrabold">HR Letter Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          This letter may have been deleted or created on another browser session.
        </p>
        <Link
          href="/hrm-app"
          className="brand-bg mt-6 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
        >
          Open HRM Workspace
        </Link>
      </div>
    );
  }

  const issueDate = formatShortDate(letter.createdAt);
  const annualCtc = letter.monthlySalary * 12;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/hrm-app"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to HRM &amp; Tasks
          </Link>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const msg = `Namaste ${letter.employeeName} ji! Aapka *${letter.type}* (${state.brand.brandName}) ready hai:\n${window.location.href}`;
                const phone = letter.employeePhone.replace(/\D/g, "").slice(-10);
                window.open(
                  `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                  "_blank"
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Share on WhatsApp
            </button>
            <button
              onClick={() => window.print()}
              className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
          </div>
        </div>

        <article className="print-container overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
          {/* Formal Company Letterhead */}
          <div className="border-b-4 border-indigo-600 bg-slate-950 p-7 text-white">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold">{state.brand.brandName}</h1>
                <p className="mt-1 text-xs text-slate-300">
                  Legal Entity: {state.brand.legalEntity}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {state.brand.supportEmail} · {state.brand.supportPhone}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                    letter.type === "Warning Notice"
                      ? "bg-rose-500/20 text-rose-200"
                      : "bg-emerald-500/20 text-emerald-200"
                  }`}
                >
                  {letter.type}
                </span>
                <p className="mt-2 text-xs text-slate-300" suppressHydrationWarning>
                  Date: {issueDate}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5 p-7 text-sm leading-relaxed text-slate-800">
            <p>
              <strong>To,</strong>
              <br />
              <strong>{letter.employeeName}</strong>
              <br />
              Designation: {letter.role} ({letter.department})
            </p>

            <p className="font-bold text-slate-950">
              Subject: {letter.type} — {state.brand.brandName}
            </p>

            <p>Dear {letter.employeeName},</p>

            {letter.type === "Offer Letter" && (
              <>
                <p>
                  We are pleased to extend an offer of employment with{" "}
                  <strong>{state.brand.legalEntity}</strong> (operating as{" "}
                  <strong>{state.brand.brandName}</strong>) for the position of{" "}
                  <strong>{letter.role}</strong> in our <strong>{letter.department}</strong>{" "}
                  department.
                </p>
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs">
                  <p>
                    <strong>Date of Joining:</strong> {letter.joiningDate}
                  </p>
                  <p className="mt-1">
                    <strong>Monthly Gross Salary:</strong> ₹
                    {letter.monthlySalary.toLocaleString("en-IN")} (Annual CTC: ₹
                    {annualCtc.toLocaleString("en-IN")})
                  </p>
                </div>
                <p>
                  We look forward to welcoming you to the team. Please sign and share a copy of this
                  letter to confirm your acceptance.
                </p>
              </>
            )}

            {letter.type === "Appointment Letter" && (
              <>
                <p>
                  Further to your acceptance of our offer, we are delighted to formally appoint you
                  as <strong>{letter.role}</strong> ({letter.department}) at{" "}
                  <strong>{state.brand.legalEntity}</strong> effective{" "}
                  <strong>{letter.joiningDate}</strong>.
                </p>
                <p>
                  Your gross monthly compensation will be{" "}
                  <strong>₹{letter.monthlySalary.toLocaleString("en-IN")}</strong> per month,
                  payable according to company payroll cycles and applicable statutory norms.
                </p>
                <p>
                  You are expected to adhere to all workplace guidelines, maintain confidentiality
                  of business information, and return all company-issued assets upon exit.
                </p>
              </>
            )}

            {letter.type === "Experience Letter" && (
              <>
                <p>
                  This is to certify that <strong>{letter.employeeName}</strong> worked with{" "}
                  <strong>{state.brand.legalEntity}</strong> ({state.brand.brandName}) as{" "}
                  <strong>{letter.role}</strong> in the <strong>{letter.department}</strong>{" "}
                  department from <strong>{letter.joiningDate}</strong> until{" "}
                  <span suppressHydrationWarning>{issueDate}</span>.
                </p>
                <p>
                  During their tenure, they demonstrated sincerity, professionalism, and strong
                  commitment towards their responsibilities. We wish them every success in their
                  future endeavors.
                </p>
              </>
            )}

            {letter.type === "Warning Notice" && (
              <>
                <p>
                  This formal notice serves to bring to your attention concerns regarding recent
                  adherence to company schedules, deliverables, or workplace policies in your role
                  as <strong>{letter.role}</strong>.
                </p>
                <p>
                  We value your contribution and expect immediate corrective action moving forward.
                  Please meet management within 48 hours to discuss an improvement plan.
                </p>
              </>
            )}

            {letter.customNote && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                <strong>Additional Note:</strong> {letter.customNote}
              </div>
            )}

            <div className="pt-8">
              <p>Warm regards,</p>
              <p className="mt-8 font-extrabold text-slate-950">Authorized Signatory</p>
              <p className="text-xs text-slate-500">
                {state.brand.legalEntity} · {state.brand.brandName}
              </p>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
