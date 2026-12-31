"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  AttendanceAppState,
  AttendanceRecord,
  AttendanceStatus,
  BranchLocation,
  Employee,
  LeaveRequest,
  PayrollSummary,
  PunchMode,
  SalaryAdvance,
} from "./attendance-types";
import { getSupabaseClient } from "./supabase";
import { useAppStore } from "./store";

const ATTENDANCE_STORAGE_KEY = "scaleflow_attendance_v1";

export function getIstDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function getIstTimeHHMM(iso?: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function getIstMinutesNow(): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
  const [hh, mm] = parts.split(":").map((n) => Number(n) || 0);
  return hh * 60 + mm;
}

function parseHHMM(val: string): number {
  const [hh, mm] = (val || "09:30").split(":").map((n) => Number(n) || 0);
  return hh * 60 + mm;
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function computeMonthlyPayroll(
  emp: Employee,
  records: AttendanceRecord[],
  advances: SalaryAdvance[],
  applyLateRule: boolean
): PayrollSummary {
  const workingDays = 26;
  const monthPrefix = getIstDate(0).slice(0, 7);
  const empMonthRecords = records.filter(
    (r) => r.employeeId === emp.id && r.date.startsWith(monthPrefix)
  );

  let presentDays = 0;
  let lateCount = 0;
  let halfDays = 0;
  let leaveDays = 0;
  let absentDays = 0;
  let overtimeHours = 0;

  for (const r of empMonthRecords) {
    if (r.status === "Present") presentDays += 1;
    else if (r.status === "Late") {
      presentDays += 1;
      lateCount += 1;
    } else if (r.status === "Half Day") halfDays += 1;
    else if (r.status === "On Leave") leaveDays += 1;
    else if (r.status === "Absent") absentDays += 1;
    overtimeHours += Math.max(0, r.overtimeHours || 0);
  }

  // Ensure demo payroll is always clear even on the 1st of a month
  const dailyRate = emp.monthlySalary / workingDays;
  const hourlyRate = dailyRate / 8;
  const overtimePay = Math.round(overtimeHours * hourlyRate * 1.25);

  const lateDeductionDays = applyLateRule ? Math.floor(lateCount / 3) * 0.5 : 0;
  const lateDeductionAmount = Math.round(lateDeductionDays * dailyRate);
  const halfDayDeductAmount = Math.round(halfDays * 0.5 * dailyRate);
  const absentDeductionAmount = Math.round(absentDays * dailyRate) + halfDayDeductAmount;

  const advanceDeduction = advances
    .filter((a) => a.employeeId === emp.id && !a.deducted)
    .reduce((s, a) => s + a.amount, 0);

  const paidEquivalentDays = presentDays + leaveDays + halfDays * 0.5;
  const earnedDays = Math.min(workingDays, Math.max(0, paidEquivalentDays));
  const baseEarned =
    empMonthRecords.length === 0
      ? 0
      : Math.round(Math.min(emp.monthlySalary, earnedDays * dailyRate));
  const grossEarned = baseEarned + overtimePay;
  const netPayable = Math.max(
    0,
    grossEarned - lateDeductionAmount - advanceDeduction
  );

  return {
    employee: emp,
    baseSalary: emp.monthlySalary,
    workingDays,
    presentDays,
    lateCount,
    halfDays,
    leaveDays,
    absentDays,
    overtimeHours: Math.round(overtimeHours * 10) / 10,
    overtimePay,
    lateDeductionDays,
    lateDeductionAmount,
    absentDeductionAmount,
    advanceDeduction,
    grossEarned,
    netPayable,
  };
}

function makeSeedHistory(
  empId: string,
  branchName: string,
  count: number,
  pattern: { lateEvery?: number; halfAt?: number; otAt?: number }
): AttendanceRecord[] {
  const out: AttendanceRecord[] = [];
  const todayStr = getIstDate(0);
  const monthPrefix = todayStr.slice(0, 7);
  const todayDay = Number(todayStr.slice(8, 10)) || 1;
  const limit = Math.min(count, Math.max(0, todayDay - 1));

  for (let i = 1; i <= limit; i += 1) {
    const day = String(i).padStart(2, "0");
    const date = `${monthPrefix}-${day}`;
    const isHalf = pattern.halfAt === i;
    const isLate = pattern.lateEvery ? i % pattern.lateEvery === 0 : false;
    const ot = pattern.otAt === i ? 2 : 0;
    const status: AttendanceStatus = isHalf
      ? "Half Day"
      : isLate
      ? "Late"
      : "Present";
    out.push({
      id: `hist-${empId}-${day}`,
      employeeId: empId,
      date,
      punchInAt: `${date}T${isLate ? "04:22:00.000Z" : "03:56:00.000Z"}`,
      punchOutAt: `${date}T${isHalf ? "08:30:00.000Z" : ot ? "14:45:00.000Z" : "13:05:00.000Z"}`,
      status,
      lateMinutes: isLate ? 22 : 0,
      workHours: isHalf ? 4.5 : ot ? 10.5 : 8.8,
      overtimeHours: ot,
      mode: "Selfie+GPS",
      branchName,
      locationNote: "Inside Office Fence",
      distanceMeters: 25 + (i % 4) * 12,
      selfieDataUrl: "",
      fieldClientNote: "",
    });
  }
  return out;
}

function buildDefaultAttendanceState(): AttendanceAppState {
  const today = getIstDate(0);
  const tomorrow = getIstDate(1);
  const yesterday = getIstDate(-1);

  const branches: BranchLocation[] = [
    {
      id: "br-hq",
      name: "Head Office · Jaipur",
      address: "MI Road, C-Scheme, Jaipur",
      lat: 26.9124,
      lng: 75.7873,
      radiusMeters: 150,
      shiftStart: "09:30",
      shiftEnd: "18:30",
      graceMinutes: 15,
    },
    {
      id: "br-showroom",
      name: "Showroom & Warehouse · Mansarovar",
      address: "Shipra Path, Mansarovar, Jaipur",
      lat: 26.8548,
      lng: 75.7644,
      radiusMeters: 200,
      shiftStart: "10:00",
      shiftEnd: "19:00",
      graceMinutes: 15,
    },
  ];

  const employees: Employee[] = [
    {
      id: "emp-1",
      code: "EMP-101",
      name: "Aarav Verma",
      phone: "9810112233",
      role: "Sales Manager",
      department: "Sales",
      branchId: "br-hq",
      pin: "1111",
      monthlySalary: 35000,
      workMode: "Office",
      active: true,
    },
    {
      id: "emp-2",
      code: "EMP-102",
      name: "Priya Sharma",
      phone: "9820223344",
      role: "Senior Accountant",
      department: "Accounts",
      branchId: "br-hq",
      pin: "2222",
      monthlySalary: 28000,
      workMode: "Office",
      active: true,
    },
    {
      id: "emp-3",
      code: "EMP-103",
      name: "Rohit Meena",
      phone: "9830334455",
      role: "Field Executive",
      department: "Sales",
      branchId: "br-showroom",
      pin: "3333",
      monthlySalary: 22000,
      workMode: "Field",
      active: true,
    },
    {
      id: "emp-4",
      code: "EMP-104",
      name: "Neha Gupta",
      phone: "9840445566",
      role: "Marketing Lead",
      department: "Marketing",
      branchId: "br-hq",
      pin: "4444",
      monthlySalary: 30000,
      workMode: "Hybrid",
      active: true,
    },
    {
      id: "emp-5",
      code: "EMP-105",
      name: "Vikram Singh",
      phone: "9850556677",
      role: "Warehouse Supervisor",
      department: "Operations",
      branchId: "br-showroom",
      pin: "5555",
      monthlySalary: 24000,
      workMode: "Office",
      active: true,
    },
    {
      id: "emp-6",
      code: "EMP-106",
      name: "Komal Jain",
      phone: "9860667788",
      role: "Front Desk Executive",
      department: "Admin",
      branchId: "br-hq",
      pin: "6666",
      monthlySalary: 18000,
      workMode: "Office",
      active: true,
    },
  ];

  const todayRecords: AttendanceRecord[] = [
    {
      id: "rec-t1",
      employeeId: "emp-1",
      date: today,
      punchInAt: `${today}T03:54:00.000Z`,
      punchOutAt: null,
      status: "Present",
      lateMinutes: 0,
      workHours: 0,
      overtimeHours: 0,
      mode: "Selfie+GPS",
      branchName: "Head Office · Jaipur",
      locationNote: "Inside Geo-Fence (24m)",
      distanceMeters: 24,
      selfieDataUrl: "",
      fieldClientNote: "",
    },
    {
      id: "rec-t2",
      employeeId: "emp-2",
      date: today,
      punchInAt: `${today}T04:22:00.000Z`,
      punchOutAt: null,
      status: "Late",
      lateMinutes: 22,
      workHours: 0,
      overtimeHours: 0,
      mode: "Kiosk PIN",
      branchName: "Head Office · Jaipur",
      locationNote: "Reception Tablet Kiosk",
      distanceMeters: 0,
      selfieDataUrl: "",
      fieldClientNote: "",
    },
    {
      id: "rec-t3",
      employeeId: "emp-3",
      date: today,
      punchInAt: `${today}T04:10:00.000Z`,
      punchOutAt: null,
      status: "Present",
      lateMinutes: 0,
      workHours: 0,
      overtimeHours: 0,
      mode: "Field Visit",
      branchName: "Showroom & Warehouse · Mansarovar",
      locationNote: "Client Site Check-In",
      distanceMeters: null,
      selfieDataUrl: "",
      fieldClientNote: "Gupta Hardware, Vaishali Nagar",
    },
    {
      id: "rec-t5",
      employeeId: "emp-5",
      date: today,
      punchInAt: `${today}T04:30:00.000Z`,
      punchOutAt: `${today}T08:45:00.000Z`,
      status: "Half Day",
      lateMinutes: 0,
      workHours: 4.2,
      overtimeHours: 0,
      mode: "Selfie+GPS",
      branchName: "Showroom & Warehouse · Mansarovar",
      locationNote: "Inside Geo-Fence (41m)",
      distanceMeters: 41,
      selfieDataUrl: "",
      fieldClientNote: "",
    },
    {
      id: "rec-t6",
      employeeId: "emp-6",
      date: today,
      punchInAt: null,
      punchOutAt: null,
      status: "On Leave",
      lateMinutes: 0,
      workHours: 0,
      overtimeHours: 0,
      mode: "Manual",
      branchName: "Head Office · Jaipur",
      locationNote: "Approved Casual Leave",
      distanceMeters: null,
      selfieDataUrl: "",
      fieldClientNote: "",
    },
  ];

  const history = [
    ...makeSeedHistory("emp-1", "Head Office · Jaipur", 22, { otAt: 10 }),
    ...makeSeedHistory("emp-2", "Head Office · Jaipur", 21, { lateEvery: 5 }),
    ...makeSeedHistory("emp-3", "Showroom & Warehouse · Mansarovar", 20, { otAt: 7 }),
    ...makeSeedHistory("emp-4", "Head Office · Jaipur", 19, { halfAt: 12 }),
    ...makeSeedHistory("emp-5", "Showroom & Warehouse · Mansarovar", 18, { halfAt: 8, lateEvery: 6 }),
    ...makeSeedHistory("emp-6", "Head Office · Jaipur", 18, {}),
  ];

  const leaves: LeaveRequest[] = [
    {
      id: "lv-1",
      employeeId: "emp-4",
      type: "Work From Home",
      fromDate: tomorrow,
      toDate: tomorrow,
      days: 1,
      reason: "Client presentation deck preparation from home",
      status: "Pending",
      createdAt: new Date().toISOString(),
    },
    {
      id: "lv-2",
      employeeId: "emp-6",
      type: "Casual Leave",
      fromDate: today,
      toDate: today,
      days: 1,
      reason: "Family function in Ajmer",
      status: "Approved",
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  const advances: SalaryAdvance[] = [
    {
      id: "adv-1",
      employeeId: "emp-3",
      amount: 3000,
      date: yesterday,
      note: "Petrol & field travel advance",
      deducted: false,
    },
    {
      id: "adv-2",
      employeeId: "emp-5",
      amount: 2000,
      date: getIstDate(-4),
      note: "Personal emergency advance",
      deducted: false,
    },
  ];

  return {
    branches,
    employees,
    records: [...todayRecords, ...history],
    leaves,
    advances,
    applyLateRule: true,
  };
}

export const DEFAULT_ATTENDANCE_STATE: AttendanceAppState = buildDefaultAttendanceState();

interface AttendanceContextValue {
  att: AttendanceAppState;
  attHydrated: boolean;
  punchIn: (params: {
    employeeId: string;
    mode: PunchMode;
    distanceMeters: number | null;
    locationNote: string;
    selfieDataUrl?: string;
    fieldClientNote?: string;
  }) => { ok: boolean; record?: AttendanceRecord; error?: string };
  punchOut: (employeeId: string) => { ok: boolean; record?: AttendanceRecord; error?: string };
  addEmployee: (emp: Omit<Employee, "id" | "code" | "active">) => Employee;
  deleteEmployee: (id: string) => void;
  addBranch: (branch: Omit<BranchLocation, "id">) => BranchLocation;
  submitLeave: (leave: Omit<LeaveRequest, "id" | "status" | "createdAt">) => LeaveRequest;
  updateLeaveStatus: (id: string, status: "Approved" | "Rejected") => void;
  addAdvance: (adv: Omit<SalaryAdvance, "id" | "deducted">) => SalaryAdvance;
  toggleAdvanceDeducted: (id: string) => void;
  deleteAdvance: (id: string) => void;
  setApplyLateRule: (val: boolean) => void;
  resetAttendanceDemo: () => void;
}

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AttendanceStoreProvider({ children }: { children: React.ReactNode }) {
  const { auth } = useAppStore();
  const [att, setAtt] = useState<AttendanceAppState>(DEFAULT_ATTENDANCE_STATE);
  const [attHydrated, setAttHydrated] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ATTENDANCE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AttendanceAppState>;
        setAtt((prev) => ({
          ...prev,
          ...parsed,
          branches: Array.isArray(parsed.branches) && parsed.branches.length > 0 ? parsed.branches : prev.branches,
          employees: Array.isArray(parsed.employees) && parsed.employees.length > 0 ? parsed.employees : prev.employees,
          records: Array.isArray(parsed.records) ? parsed.records : prev.records,
          leaves: Array.isArray(parsed.leaves) ? parsed.leaves : prev.leaves,
          advances: Array.isArray(parsed.advances) ? parsed.advances : prev.advances,
        }));
      }
    } catch {
      // keep defaults
    } finally {
      setAttHydrated(true);
    }
  }, []);

  // Optional Supabase load
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb || !auth.workspaceId || auth.cloudStatus !== "connected") return;
    sb.from("attendance_workspaces")
      .select("data")
      .eq("workspace_id", auth.workspaceId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data?.data) {
          setAtt((prev) => ({ ...prev, ...(data.data as Partial<AttendanceAppState>) }));
        }
      });
  }, [auth.workspaceId, auth.cloudStatus]);

  // Persist to localStorage + optional Supabase
  useEffect(() => {
    if (!attHydrated) return;
    try {
      window.localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(att));
    } catch {
      // ignore quota
    }
    const sb = getSupabaseClient();
    if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
      void sb
        .from("attendance_workspaces")
        .upsert({
          workspace_id: auth.workspaceId,
          data: att,
          updated_at: new Date().toISOString(),
        })
        .then(() => undefined);
    }
  }, [att, attHydrated, auth.workspaceId, auth.cloudStatus]);

  // Cross-tab instant sync (so /salary-slip/[id] reflects latest changes)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === ATTENDANCE_STORAGE_KEY && e.newValue) {
        try {
          setAtt(JSON.parse(e.newValue) as AttendanceAppState);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const punchIn = useCallback(
    (params: {
      employeeId: string;
      mode: PunchMode;
      distanceMeters: number | null;
      locationNote: string;
      selfieDataUrl?: string;
      fieldClientNote?: string;
    }) => {
      const emp = att.employees.find((e) => e.id === params.employeeId);
      if (!emp) return { ok: false, error: "Employee not found." };
      const branch = att.branches.find((b) => b.id === emp.branchId) || att.branches[0];
      const today = getIstDate(0);

      const existing = att.records.find(
        (r) => r.employeeId === emp.id && r.date === today && r.punchInAt
      );
      if (existing) {
        return {
          ok: false,
          error: `${emp.name} already punched in today at ${getIstTimeHHMM(existing.punchInAt)}.`,
        };
      }

      // Geo-fence enforcement for non-field punches with known distance
      if (
        emp.workMode === "Office" &&
        params.mode === "Selfie+GPS" &&
        params.distanceMeters !== null &&
        branch &&
        params.distanceMeters > branch.radiusMeters
      ) {
        return {
          ok: false,
          error: `Outside Geo-Fence! You are ${params.distanceMeters}m away (allowed radius: ${branch.radiusMeters}m from ${branch.name}).`,
        };
      }

      const nowIso = new Date().toISOString();
      const shiftStartMins = parseHHMM(branch?.shiftStart || "09:30");
      const grace = branch?.graceMinutes ?? 15;
      const nowMins = getIstMinutesNow();
      const lateMinutes = Math.max(0, nowMins - (shiftStartMins + grace));
      const status: AttendanceStatus = lateMinutes > 0 ? "Late" : "Present";

      const record: AttendanceRecord = {
        id: uid("rec"),
        employeeId: emp.id,
        date: today,
        punchInAt: nowIso,
        punchOutAt: null,
        status,
        lateMinutes,
        workHours: 0,
        overtimeHours: 0,
        mode: params.mode,
        branchName: branch?.name || "Head Office",
        locationNote: params.locationNote,
        distanceMeters: params.distanceMeters,
        selfieDataUrl: params.selfieDataUrl || "",
        fieldClientNote: params.fieldClientNote || "",
      };

      setAtt((prev) => ({
        ...prev,
        records: [
          record,
          ...prev.records.filter(
            (r) => !(r.employeeId === emp.id && r.date === today && !r.punchInAt)
          ),
        ],
      }));
      return { ok: true, record };
    },
    [att.employees, att.branches, att.records]
  );

  const punchOut = useCallback(
    (employeeId: string) => {
      const today = getIstDate(0);
      const emp = att.employees.find((e) => e.id === employeeId);
      const target = att.records.find(
        (r) => r.employeeId === employeeId && r.date === today && r.punchInAt
      );
      if (!target) {
        return { ok: false, error: `${emp?.name || "Staff"} has not punched in today yet.` };
      }
      if (target.punchOutAt) {
        return {
          ok: false,
          error: `${emp?.name || "Staff"} already punched out at ${getIstTimeHHMM(target.punchOutAt)}.`,
        };
      }
      const nowIso = new Date().toISOString();
      const hrs = Math.max(
        0.1,
        Math.round(
          ((new Date(nowIso).getTime() - new Date(target.punchInAt!).getTime()) / 3600000) * 10
        ) / 10
      );
      const overtimeHours = Math.max(0, Math.round((hrs - 9) * 10) / 10);
      const updated: AttendanceRecord = {
        ...target,
        punchOutAt: nowIso,
        workHours: hrs,
        overtimeHours,
        status: hrs > 0 && hrs < 5 && target.status !== "On Leave" ? "Half Day" : target.status,
      };
      setAtt((prev) => ({
        ...prev,
        records: prev.records.map((r) => (r.id === target.id ? updated : r)),
      }));
      return { ok: true, record: updated };
    },
    [att.employees, att.records]
  );

  const addEmployee = useCallback(
    (emp: Omit<Employee, "id" | "code" | "active">): Employee => {
      const nextNum = 101 + att.employees.length;
      const created: Employee = {
        ...emp,
        id: uid("emp"),
        code: `EMP-${nextNum}`,
        active: true,
      };
      setAtt((prev) => ({ ...prev, employees: [...prev.employees, created] }));
      return created;
    },
    [att.employees.length]
  );

  const deleteEmployee = useCallback((id: string) => {
    setAtt((prev) => ({
      ...prev,
      employees: prev.employees.filter((e) => e.id !== id),
    }));
  }, []);

  const addBranch = useCallback((branch: Omit<BranchLocation, "id">): BranchLocation => {
    const created: BranchLocation = { ...branch, id: uid("br") };
    setAtt((prev) => ({ ...prev, branches: [...prev.branches, created] }));
    return created;
  }, []);

  const submitLeave = useCallback(
    (leave: Omit<LeaveRequest, "id" | "status" | "createdAt">): LeaveRequest => {
      const created: LeaveRequest = {
        ...leave,
        id: uid("lv"),
        status: "Pending",
        createdAt: new Date().toISOString(),
      };
      setAtt((prev) => ({ ...prev, leaves: [created, ...prev.leaves] }));
      return created;
    },
    []
  );

  const updateLeaveStatus = useCallback(
    (id: string, status: "Approved" | "Rejected") => {
      const today = getIstDate(0);
      setAtt((prev) => {
        const target = prev.leaves.find((l) => l.id === id);
        let nextRecords = prev.records;
        if (
          target &&
          status === "Approved" &&
          target.fromDate <= today &&
          target.toDate >= today
        ) {
          const exists = prev.records.some(
            (r) => r.employeeId === target.employeeId && r.date === today
          );
          if (!exists) {
            const emp = prev.employees.find((e) => e.id === target.employeeId);
            const branch =
              prev.branches.find((b) => b.id === emp?.branchId) || prev.branches[0];
            nextRecords = [
              {
                id: uid("rec"),
                employeeId: target.employeeId,
                date: today,
                punchInAt: null,
                punchOutAt: null,
                status: "On Leave",
                lateMinutes: 0,
                workHours: 0,
                overtimeHours: 0,
                mode: "Manual",
                branchName: branch?.name || "Head Office",
                locationNote: `Approved ${target.type}`,
                distanceMeters: null,
                selfieDataUrl: "",
                fieldClientNote: "",
              },
              ...prev.records,
            ];
          }
        }
        return {
          ...prev,
          leaves: prev.leaves.map((l) => (l.id === id ? { ...l, status } : l)),
          records: nextRecords,
        };
      });
    },
    []
  );

  const addAdvance = useCallback((adv: Omit<SalaryAdvance, "id" | "deducted">): SalaryAdvance => {
    const created: SalaryAdvance = { ...adv, id: uid("adv"), deducted: false };
    setAtt((prev) => ({ ...prev, advances: [created, ...prev.advances] }));
    return created;
  }, []);

  const toggleAdvanceDeducted = useCallback((id: string) => {
    setAtt((prev) => ({
      ...prev,
      advances: prev.advances.map((a) =>
        a.id === id ? { ...a, deducted: !a.deducted } : a
      ),
    }));
  }, []);

  const deleteAdvance = useCallback((id: string) => {
    setAtt((prev) => ({
      ...prev,
      advances: prev.advances.filter((a) => a.id !== id),
    }));
  }, []);

  const setApplyLateRule = useCallback((val: boolean) => {
    setAtt((prev) => ({ ...prev, applyLateRule: val }));
  }, []);

  const resetAttendanceDemo = useCallback(() => {
    setAtt(buildDefaultAttendanceState());
    try {
      window.localStorage.removeItem(ATTENDANCE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <AttendanceContext.Provider
      value={{
        att,
        attHydrated,
        punchIn,
        punchOut,
        addEmployee,
        deleteEmployee,
        addBranch,
        submitLeave,
        updateLeaveStatus,
        addAdvance,
        toggleAdvanceDeducted,
        deleteAdvance,
        setApplyLateRule,
        resetAttendanceDemo,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendanceStore(): AttendanceContextValue {
  const ctx = useContext(AttendanceContext);
  if (!ctx) throw new Error("useAttendanceStore must be used inside AttendanceStoreProvider");
  return ctx;
}
