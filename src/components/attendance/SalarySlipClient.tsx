"use client";

import Link from "next/link";
import { ArrowLeft, MessageCircle, Printer, ScanFace } from "lucide-react";
import { useAppStore } from "@/lib/store";
import {
  computeMonthlyPayroll,
  getIstDate,
  useAttendanceStore,
} from "@/lib/attendance-store";

export function SalarySlipClient({ id }: { id: string }) {
  const { state } = useAppStore();
  const { att } = useAttendanceStore();
  const emp = att.employees.find((e) => e.id === id || e.code === id);

  if (!emp) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <ScanFace className="h-12 w-12 text-indigo-400" />
        <h1 className="mt-4 text-2xl font-extrabold">Salary Slip Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          This staff record may have been removed or belongs to another browser session.
        </p>
        <Link
          href="/attendance-app"
          className="brand-bg mt-6 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
        >
          Open Attendance Workspace
        </Link>
      </div>
    );
  }

  const branch = att.branches.find((b) => b.id === emp.branchId) || att.branches[0];
  const payroll = computeMonthlyPayroll(emp, att.records, att.advances, att.applyLateRule);
  const monthLabel = getIstDate(0).slice(0, 7);

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/attendance-app"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Attendance
          </Link>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const msg = `Namaste ${emp.name} ji! Aapki ${monthLabel} salary slip ready hai. Net Payable: ₹${payroll.netPayable.toLocaleString("en-IN")}. View/Print PDF:\n${window.location.href}`;
                const phone = emp.phone.replace(/\D/g, "").slice(-10);
                window.open(
                  `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                  "_blank"
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Slip
            </button>
            <button
              onClick={() => window.print()}
              className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
          </div>
        </div>

        <div className="print-container overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 bg-slate-950 p-6 text-white">
            <div>
              <p className="text-xl font-extrabold">{state.brand.brandName}</p>
              <p className="mt-0.5 text-xs text-slate-300">
                Legal Entity: {state.brand.legalEntity}
              </p>
              {branch && (
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {branch.name} · {branch.address}
                </p>
              )}
            </div>
            <div className="text-right">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                Salary Slip
              </span>
              <p className="mt-2 font-mono text-sm font-bold text-emerald-300" suppressHydrationWarning>
                {monthLabel}
              </p>
            </div>
          </div>

          <div className="p-6">
            {/* Employee Info */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="font-semibold text-slate-500">Employee</p>
                <p className="mt-0.5 font-extrabold text-slate-950">{emp.name}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Emp Code</p>
                <p className="mt-0.5 font-mono font-bold text-slate-950">{emp.code}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Role / Dept</p>
                <p className="mt-0.5 font-bold text-slate-950">
                  {emp.role} ({emp.department})
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Work Mode</p>
                <p className="mt-0.5 font-bold text-slate-950">{emp.workMode}</p>
              </div>
            </div>

            {/* Attendance Summary */}
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 text-center text-xs sm:grid-cols-5">
              <div>
                <p className="font-semibold text-slate-500">Working Days</p>
                <p className="mt-0.5 text-base font-extrabold">{payroll.workingDays}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Present</p>
                <p className="mt-0.5 text-base font-extrabold text-emerald-700">{payroll.presentDays}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Late Marks</p>
                <p className="mt-0.5 text-base font-extrabold text-amber-700">{payroll.lateCount}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Half Days</p>
                <p className="mt-0.5 text-base font-extrabold">{payroll.halfDays}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Leaves</p>
                <p className="mt-0.5 text-base font-extrabold text-indigo-700">{payroll.leaveDays}</p>
              </div>
            </div>

            {/* Earnings vs Deductions */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 p-4 text-xs">
                <p className="font-extrabold uppercase tracking-wider text-emerald-700">
                  Earnings
                </p>
                <div className="mt-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Monthly Base Salary</span>
                    <span className="font-bold">₹{payroll.baseSalary.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Earned (Attendance Pro-rata)</span>
                    <span className="font-bold">
                      ₹{(payroll.grossEarned - payroll.overtimePay).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Overtime ({payroll.overtimeHours} hrs)</span>
                    <span className="font-bold text-emerald-700">
                      ₹{payroll.overtimePay.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold">
                    <span>Gross Earnings</span>
                    <span>₹{payroll.grossEarned.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-rose-200 p-4 text-xs">
                <p className="font-extrabold uppercase tracking-wider text-rose-700">
                  Deductions
                </p>
                <div className="mt-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Late Rule ({payroll.lateDeductionDays}d)
                    </span>
                    <span className="font-bold text-amber-700">
                      ₹{payroll.lateDeductionAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Salary Advance Khata</span>
                    <span className="font-bold text-rose-600">
                      ₹{payroll.advanceDeduction.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold">
                    <span>Total Deductions</span>
                    <span>
                      ₹{(payroll.lateDeductionAmount + payroll.advanceDeduction).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Net Payable Banner */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-950 p-5 text-white">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Net Payable Salary
                </p>
                <p className="text-[11px] text-slate-400">
                  System-generated payslip · No signature required
                </p>
              </div>
              <p className="text-3xl font-extrabold text-emerald-400">
                ₹{payroll.netPayable.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
