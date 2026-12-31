"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarDays,
  Camera,
  CameraOff,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  Moon,
  Plus,
  RotateCcw,
  ScanFace,
  Sun,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import {
  computeMonthlyPayroll,
  getIstDate,
  getIstTimeHHMM,
  haversineMeters,
  useAttendanceStore,
} from "@/lib/attendance-store";
import { playScanSound } from "@/components/qr/QrCodeCanvas";
import type { LeaveType, WorkMode } from "@/lib/attendance-types";

type AttTab =
  | "overview"
  | "punch"
  | "kiosk"
  | "leaves"
  | "payroll"
  | "staff";

interface BannerState {
  kind: "ok" | "error";
  title: string;
  message: string;
}

export function AttendanceWorkspace() {
  const { state } = useAppStore();
  const {
    att,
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
  } = useAttendanceStore();

  const [tab, setTab] = useState<AttTab>("overview");
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [summaryLang, setSummaryLang] = useState<"hinglish" | "english">("hinglish");
  const [origin, setOrigin] = useState("");

  // Live Punch-In state
  const [selectedEmpId, setSelectedEmpId] = useState("emp-4");
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState("");
  const [selfieUrl, setSelfieUrl] = useState("");
  const [gpsStatus, setGpsStatus] = useState<"idle" | "checking" | "ready" | "error">("idle");
  const [gpsDistance, setGpsDistance] = useState<number | null>(28);
  const [gpsLabel, setGpsLabel] = useState("Simulated Inside Office (28m)");
  const [isFieldVisit, setIsFieldVisit] = useState(false);
  const [fieldNote, setFieldNote] = useState("");
  const [punchBanner, setPunchBanner] = useState<BannerState | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const punchBannerRef = useRef<HTMLDivElement | null>(null);

  // Kiosk PIN state
  const [kioskMode, setKioskMode] = useState<"in" | "out">("in");
  const [kioskPin, setKioskPin] = useState("");
  const [kioskBanner, setKioskBanner] = useState<BannerState | null>(null);
  const kioskBannerRef = useRef<HTMLDivElement | null>(null);

  // Leave form
  const [lvEmpId, setLvEmpId] = useState("emp-1");
  const [lvType, setLvType] = useState<LeaveType>("Casual Leave");
  const [lvFrom, setLvFrom] = useState(() => getIstDate(1));
  const [lvTo, setLvTo] = useState(() => getIstDate(1));
  const [lvReason, setLvReason] = useState("");

  // Advance form
  const [advEmpId, setAdvEmpId] = useState("emp-1");
  const [advAmt, setAdvAmt] = useState("");
  const [advNote, setAdvNote] = useState("");

  // Staff form
  const [eName, setEName] = useState("");
  const [ePhone, setEPhone] = useState("");
  const [eRole, setERole] = useState("");
  const [eDept, setEDept] = useState("Sales");
  const [eBranchId, setEBranchId] = useState(att.branches[0]?.id || "br-hq");
  const [eSalary, setESalary] = useState("22000");
  const [ePin, setEPin] = useState("");
  const [eWorkMode, setEWorkMode] = useState<WorkMode>("Office");

  // Branch form
  const [bName, setBName] = useState("");
  const [bAddr, setBAddr] = useState("");
  const [bLat, setBLat] = useState("26.9124");
  const [bLng, setBLng] = useState("75.7873");
  const [bRadius, setBRadius] = useState("150");
  const [bStart, setBStart] = useState("09:30");
  const [bEnd, setBEnd] = useState("18:30");
  const [bGrace, setBGrace] = useState("15");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  };

  useEffect(() => {
    if (tab !== "punch") stopCamera();
    return () => stopCamera();
  }, [tab]);

  const startSelfieCamera = async () => {
    setCamError("");
    setSelfieUrl("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamActive(true);
    } catch {
      setCamError("Camera permission blocked or unavailable. You can still test GPS / punch-in below.");
    }
  };

  const captureSelfie = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = 320;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const vw = video.videoWidth || 320;
    const vh = video.videoHeight || 320;
    const side = Math.min(vw, vh);
    const sx = (vw - side) / 2;
    const sy = (vh - side) / 2;
    ctx.drawImage(video, sx, sy, side, side, 0, 0, 320, 320);
    setSelfieUrl(canvas.toDataURL("image/jpeg", 0.72));
    stopCamera();
    showToast("Live selfie captured!");
  };

  const checkLiveGps = () => {
    const emp = att.employees.find((e) => e.id === selectedEmpId);
    const branch = att.branches.find((b) => b.id === emp?.branchId) || att.branches[0];
    if (!navigator.geolocation) {
      setGpsStatus("error");
      setGpsLabel("GPS not supported — use simulate buttons below");
      return;
    }
    setGpsStatus("checking");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = haversineMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          branch.lat,
          branch.lng
        );
        setGpsDistance(dist);
        setGpsStatus("ready");
        setGpsLabel(`Live GPS: ${dist}m from ${branch.name}`);
        showToast(`GPS verified: ${dist}m away`);
      },
      () => {
        setGpsStatus("error");
        setGpsLabel("Location blocked — use Demo Inside/Outside buttons");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const today = getIstDate(0);
  const todayRecords = useMemo(
    () => att.records.filter((r) => r.date === today),
    [att.records, today]
  );

  const presentToday = todayRecords.filter(
    (r) => r.status === "Present" || r.status === "Late" || r.status === "Half Day"
  ).length;
  const lateToday = todayRecords.filter((r) => r.status === "Late").length;
  const fieldToday = todayRecords.filter((r) => r.mode === "Field Visit").length;
  const onLeaveToday = todayRecords.filter((r) => r.status === "On Leave").length;
  const notPunchedCount = Math.max(
    0,
    att.employees.filter(
      (e) => !todayRecords.some((r) => r.employeeId === e.id)
    ).length
  );
  const pendingLeaves = att.leaves.filter((l) => l.status === "Pending");

  const payrollList = useMemo(
    () =>
      att.employees.map((emp) =>
        computeMonthlyPayroll(emp, att.records, att.advances, att.applyLateRule)
      ),
    [att.employees, att.records, att.advances, att.applyLateRule]
  );
  const totalNetPayroll = payrollList.reduce((s, p) => s + p.netPayable, 0);
  const totalPendingAdvances = att.advances
    .filter((a) => !a.deducted)
    .reduce((s, a) => s + a.amount, 0);

  const selectedEmp =
    att.employees.find((e) => e.id === selectedEmpId) || att.employees[0];
  const selectedBranch =
    att.branches.find((b) => b.id === selectedEmp?.branchId) || att.branches[0];
  const selectedTodayRec = todayRecords.find((r) => r.employeeId === selectedEmp?.id);

  const isInsideFence =
    isFieldVisit ||
    selectedEmp?.workMode === "Field" ||
    gpsDistance === null ||
    !selectedBranch ||
    gpsDistance <= selectedBranch.radiusMeters;

  const ownerSummaryText = useMemo(() => {
    const lateNames = todayRecords
      .filter((r) => r.status === "Late")
      .map((r) => att.employees.find((e) => e.id === r.employeeId)?.name)
      .filter(Boolean);
    const pendingNames = att.employees
      .filter((e) => !todayRecords.some((r) => r.employeeId === e.id))
      .map((e) => e.name);
    if (summaryLang === "hinglish") {
      return `Good Morning! Aaj (${today}) ${state.brand.brandName} Attendance Update:\n✅ Present: ${presentToday}/${att.employees.length}\n⏰ Late: ${lateToday}${lateNames.length ? ` (${lateNames.join(", ")})` : ""}\n🚗 Field Visits: ${fieldToday}\n🏖 On Leave: ${onLeaveToday}\n⏳ Abhi Punch-In Nahi Kiya: ${notPunchedCount}${pendingNames.length ? ` (${pendingNames.join(", ")})` : ""}\n📋 Pending Leave Approvals: ${pendingLeaves.length}`;
    }
    return `${state.brand.brandName} Daily Attendance Summary (${today}):\n• Present: ${presentToday}/${att.employees.length}\n• Late Arrivals: ${lateToday}${lateNames.length ? ` (${lateNames.join(", ")})` : ""}\n• Field Visits: ${fieldToday}\n• On Leave: ${onLeaveToday}\n• Not Punched In: ${notPunchedCount}${pendingNames.length ? ` (${pendingNames.join(", ")})` : ""}\n• Pending Leaves: ${pendingLeaves.length}`;
  }, [
    summaryLang,
    today,
    state.brand.brandName,
    presentToday,
    att.employees,
    lateToday,
    fieldToday,
    onLeaveToday,
    notPunchedCount,
    pendingLeaves.length,
    todayRecords,
  ]);

  const handleLivePunchIn = () => {
    if (!selectedEmp) return;
    const mode = isFieldVisit || selectedEmp.workMode === "Field" ? "Field Visit" : "Selfie+GPS";
    const res = punchIn({
      employeeId: selectedEmp.id,
      mode,
      distanceMeters: isFieldVisit ? null : gpsDistance,
      locationNote: isFieldVisit
        ? "Client Site Check-In"
        : gpsLabel || "Geo-Fence Verified",
      selfieDataUrl: selfieUrl,
      fieldClientNote: isFieldVisit ? fieldNote.trim() : "",
    });
    if (!res.ok) {
      setPunchBanner({ kind: "error", title: "PUNCH-IN BLOCKED!", message: res.error || "Unable to punch in." });
      playScanSound("alert");
    } else {
      setPunchBanner({
        kind: "ok",
        title: res.record?.status === "Late" ? "PUNCHED IN (LATE)" : "PUNCHED IN SUCCESSFULLY ✓",
        message: `${selectedEmp.name} · ${res.record?.mode} · ${getIstTimeHHMM(res.record?.punchInAt)}${
          res.record?.lateMinutes ? ` (${res.record.lateMinutes}m late)` : ""
        }`,
      });
      setSelfieUrl("");
      setFieldNote("");
      playScanSound("ok");
    }
    setTimeout(() => {
      punchBannerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 30);
  };

  const handleLivePunchOut = () => {
    if (!selectedEmp) return;
    const res = punchOut(selectedEmp.id);
    if (!res.ok) {
      setPunchBanner({ kind: "error", title: "CANNOT PUNCH OUT", message: res.error || "Try again." });
      playScanSound("alert");
    } else {
      setPunchBanner({
        kind: "ok",
        title: "PUNCHED OUT ✓",
        message: `${selectedEmp.name} · Worked ${res.record?.workHours}h${
          res.record?.overtimeHours ? ` (OT: ${res.record.overtimeHours}h)` : ""
        }`,
      });
      playScanSound("ok");
    }
  };

  const handleKioskSubmit = (overridePin?: string) => {
    const pin = (overridePin ?? kioskPin).trim();
    if (pin.length < 4) return;
    const emp = att.employees.find((e) => e.pin === pin);
    if (!emp) {
      setKioskBanner({
        kind: "error",
        title: "INVALID PIN",
        message: `No staff found for PIN "${pin}". Try demo PINs below (e.g. 4444 or 1111).`,
      });
      setKioskPin("");
      playScanSound("alert");
      return;
    }
    if (kioskMode === "in") {
      const res = punchIn({
        employeeId: emp.id,
        mode: "Kiosk PIN",
        distanceMeters: 0,
        locationNote: "Reception Tablet Kiosk",
      });
      if (!res.ok) {
        setKioskBanner({ kind: "error", title: "ALREADY IN", message: res.error || "" });
        playScanSound("alert");
      } else {
        setKioskBanner({
          kind: "ok",
          title: `WELCOME, ${emp.name.toUpperCase()}!`,
          message: `Punched In via Kiosk · ${res.record?.status} · ${getIstTimeHHMM(res.record?.punchInAt)}`,
        });
        playScanSound("ok");
      }
    } else {
      const res = punchOut(emp.id);
      if (!res.ok) {
        setKioskBanner({ kind: "error", title: "CHECK-OUT ERROR", message: res.error || "" });
        playScanSound("alert");
      } else {
        setKioskBanner({
          kind: "ok",
          title: `GOODBYE, ${emp.name.toUpperCase()}!`,
          message: `Punched Out · Total ${res.record?.workHours} hrs today.`,
        });
        playScanSound("ok");
      }
    }
    setKioskPin("");
    setTimeout(() => {
      kioskBannerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 30);
  };

  const exportPayrollCsv = () => {
    const header =
      "EmpCode,Name,Department,BaseSalary,Present,LateCount,HalfDays,LeaveDays,OvertimeHrs,OvertimePay,LateDeduction,AdvanceDeduction,NetPayable";
    const rows = payrollList.map(
      (p) =>
        `"${p.employee.code}","${p.employee.name}","${p.employee.department}",${p.baseSalary},${p.presentDays},${p.lateCount},${p.halfDays},${p.leaveDays},${p.overtimeHours},${p.overtimePay},${p.lateDeductionAmount},${p.advanceDeduction},${p.netPayable}`
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll-${today.slice(0, 7)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Payroll CSV downloaded!");
  };

  const surface = dark
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";
  const muted = dark ? "text-slate-400" : "text-slate-500";
  const shellBg = dark ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900";
  const inputCls = dark
    ? "border-slate-700 bg-slate-950 text-white"
    : "border-slate-200 bg-white text-slate-900";

  return (
    <div className={`min-h-screen ${shellBg}`}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-950 px-4 py-3 text-xs font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}

      {/* Top App Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
          dark ? "border-slate-800 bg-slate-950/90" : "border-slate-200 bg-white/90"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Back to Website"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="brand-bg flex h-8 w-8 items-center justify-center rounded-lg text-white">
                <ScanFace className="h-4 w-4" />
              </span>
              <div className="leading-none">
                <span className="block text-sm font-extrabold">
                  {state.brand.brandName} · Attendance
                </span>
                <span className={`text-[10px] font-medium ${muted}`}>
                  Selfie+GPS · Kiosk · Leaves · Salary Slips
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold md:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Sales CRM ↗
            </Link>
            <Link
              href="/qr-app"
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold md:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              QR Check-In ↗
            </Link>
            <Link
              href="/hrm-app"
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold lg:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              HRM &amp; Tasks ↗
            </Link>
            <Link
              href="/restaurant-app"
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold xl:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Restaurant ↗
            </Link>
            <Link
              href="/hotel-app"
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold xl:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Hotel ↗
            </Link>
            <button
              onClick={() => setDark((d) => !d)}
              className={`rounded-lg border p-2 ${
                dark ? "border-slate-700 bg-slate-900 text-amber-400" : "border-slate-200 bg-white text-slate-600"
              }`}
              title="Toggle Theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => {
                resetAttendanceDemo();
                setPunchBanner(null);
                setKioskBanner(null);
                showToast("Attendance demo data reset!");
              }}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:text-rose-600 dark:border-slate-700"
              title="Reset Demo Data"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Thumb-swipeable Tabs */}
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {(
            [
              { id: "overview", label: "Overview", icon: LayoutDashboard },
              { id: "punch", label: "Live Punch-In", icon: Camera },
              { id: "kiosk", label: "Kiosk Mode", icon: ScanFace },
              {
                id: "leaves",
                label: `Leaves & Advances${pendingLeaves.length ? ` (${pendingLeaves.length})` : ""}`,
                icon: CalendarDays,
              },
              { id: "payroll", label: "Payroll & Slips", icon: IndianRupee },
              { id: "staff", label: `Staff & Branches (${att.employees.length})`, icon: Users },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === item.id
                  ? "brand-bg text-white shadow-sm"
                  : dark
                  ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Present Today</p>
                <p className="mt-1.5 text-2xl font-extrabold text-emerald-600">
                  {presentToday}/{att.employees.length}
                </p>
                <p className={`mt-1 text-xs ${muted}`} suppressHydrationWarning>
                  {today}
                </p>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Late Arrivals</p>
                <p className="mt-1.5 text-2xl font-extrabold text-amber-600">{lateToday}</p>
                <p className={`mt-1 text-xs ${muted}`}>After 15m grace</p>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Field Visits</p>
                <p className="mt-1.5 text-2xl font-extrabold text-indigo-600">{fieldToday}</p>
                <p className={`mt-1 text-xs ${muted}`}>Client site check-ins</p>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Not Punched In</p>
                <p className="mt-1.5 text-2xl font-extrabold text-rose-600">{notPunchedCount}</p>
                <p className={`mt-1 text-xs ${muted}`}>{onLeaveToday} on leave</p>
              </div>
              <div className={`col-span-2 rounded-2xl border p-4 sm:p-5 lg:col-span-1 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Pending Leaves</p>
                <p className="mt-1.5 text-2xl font-extrabold">{pendingLeaves.length}</p>
                {pendingLeaves.length > 0 ? (
                  <button
                    onClick={() => setTab("leaves")}
                    className="brand-text mt-1 text-xs font-bold hover:underline"
                  >
                    Approve now →
                  </button>
                ) : (
                  <p className="mt-1 text-xs font-semibold text-emerald-600">All clear ✓</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Today's Staff Roster */}
              <div className={`rounded-2xl border p-5 sm:p-6 lg:col-span-2 ${surface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold">Today&apos;s Live Attendance</h2>
                    <p className={`text-xs ${muted}`}>Zero proxy check-ins · GPS &amp; Selfie verified</p>
                  </div>
                  <button
                    onClick={() => setTab("punch")}
                    className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <Camera className="h-3.5 w-3.5" /> Punch In Now
                  </button>
                </div>

                <div className="mt-4 space-y-2.5">
                  {att.employees.map((emp) => {
                    const rec = todayRecords.find((r) => r.employeeId === emp.id);
                    const statusLabel = rec?.status || "Not In Yet";
                    return (
                      <div
                        key={emp.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                          dark ? "border-slate-800 bg-slate-950/50" : "border-slate-200/80 bg-slate-50/50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {rec?.selfieDataUrl ? (
                            <img
                              src={rec.selfieDataUrl}
                              alt={emp.name}
                              className="h-10 w-10 rounded-full object-cover ring-2 ring-emerald-500/40"
                            />
                          ) : (
                            <div className="brand-soft-bg brand-text flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold">
                              {emp.name
                                .split(" ")
                                .map((s) => s[0])
                                .join("")
                                .slice(0, 2)}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold">
                              {emp.name}{" "}
                              <span className={`text-[11px] font-medium ${muted}`}>
                                · {emp.role}
                              </span>
                            </p>
                            <p className={`text-[11px] ${muted}`} suppressHydrationWarning>
                              {rec ? (
                                rec.punchInAt ? (
                                  <>
                                    {`In: ${getIstTimeHHMM(rec.punchInAt)}`}
                                    {rec.punchOutAt ? ` · Out: ${getIstTimeHHMM(rec.punchOutAt)}` : ""}
                                    {rec.mode ? ` · ${rec.mode}` : ""}
                                    {rec.distanceMeters !== null ? ` (${rec.distanceMeters}m)` : ""}
                                    {rec.fieldClientNote ? ` · 📍 ${rec.fieldClientNote}` : ""}
                                  </>
                                ) : (
                                  <>{rec.locationNote || rec.status}</>
                                )
                              ) : (
                                <>Waiting for check-in · PIN: {emp.pin}</>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                              statusLabel === "Present"
                                ? "bg-emerald-50 text-emerald-700"
                                : statusLabel === "Late"
                                ? "bg-amber-50 text-amber-800"
                                : statusLabel === "Half Day"
                                ? "bg-orange-50 text-orange-700"
                                : statusLabel === "On Leave"
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-slate-200/80 text-slate-600"
                            }`}
                          >
                            {statusLabel}
                          </span>
                          {rec && rec.punchInAt && !rec.punchOutAt && (
                            <button
                              onClick={() => {
                                const out = punchOut(emp.id);
                                if (out.ok) showToast(`${emp.name} punched out (${out.record?.workHours}h)!`);
                              }}
                              className="rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-slate-800"
                            >
                              Punch Out
                            </button>
                          )}
                          {!rec && (
                            <button
                              onClick={() => {
                                setSelectedEmpId(emp.id);
                                setTab("punch");
                              }}
                              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700"
                            >
                              Clock In
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 10 AM Owner WhatsApp Summary */}
              <div className={`h-fit rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold">10 AM Owner Summary</h2>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold dark:bg-slate-800">
                    <button
                      onClick={() => setSummaryLang("hinglish")}
                      className={`rounded-md px-2 py-1 ${
                        summaryLang === "hinglish" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                      }`}
                    >
                      Hinglish
                    </button>
                    <button
                      onClick={() => setSummaryLang("english")}
                      className={`rounded-md px-2 py-1 ${
                        summaryLang === "english" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>
                <pre
                  className="mt-3 whitespace-pre-wrap rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 font-sans text-xs leading-relaxed text-slate-900"
                  suppressHydrationWarning
                >
                  {ownerSummaryText}
                </pre>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(ownerSummaryText);
                      showToast("Summary copied!");
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                  <button
                    onClick={() => {
                      window.open(
                        `https://wa.me/?text=${encodeURIComponent(ownerSummaryText)}`,
                        "_blank"
                      );
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE SELFIE + GPS PUNCH-IN */}
        {tab === "punch" && (
          <div className="mx-auto max-w-2xl space-y-4">
            <div ref={punchBannerRef} className="scroll-mt-32">
              {punchBanner && (
                <div
                  className={`rounded-3xl border-2 p-5 text-center shadow-xl ${
                    punchBanner.kind === "ok"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                      : "border-rose-500 bg-rose-50 text-rose-950"
                  }`}
                >
                  {punchBanner.kind === "ok" ? (
                    <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="mx-auto h-10 w-10 text-rose-600" />
                  )}
                  <h3 className="mt-2 text-xl font-extrabold">{punchBanner.title}</h3>
                  <p className="mt-1 text-sm font-semibold" suppressHydrationWarning>
                    {punchBanner.message}
                  </p>
                </div>
              )}
            </div>

            <div className={`rounded-3xl border p-5 sm:p-6 shadow-xl ${surface}`}>
              <h2 className="text-lg font-extrabold">Selfie + GPS Geo-Fenced Punch-In</h2>
              <p className={`mt-0.5 text-xs ${muted}`}>
                Camera-only selfie (blocks gallery photos) + office radius lock.
              </p>

              {/* Staff Selector */}
              <div className="mt-4">
                <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                  Select Staff Member
                </label>
                <select
                  value={selectedEmpId}
                  onChange={(e) => {
                    setSelectedEmpId(e.target.value);
                    setPunchBanner(null);
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold ${inputCls}`}
                >
                  {att.employees.map((e) => {
                    const rec = todayRecords.find((r) => r.employeeId === e.id);
                    return (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.workMode} · {rec?.status || "Not Punched In"})
                      </option>
                    );
                  })}
                </select>
                {selectedBranch && (
                  <p className={`mt-1.5 text-[11px] ${muted}`}>
                    Assigned Branch: <strong>{selectedBranch.name}</strong> · Allowed radius:{" "}
                    <strong>{selectedBranch.radiusMeters}m</strong> · Shift:{" "}
                    {selectedBranch.shiftStart}–{selectedBranch.shiftEnd}
                  </p>
                )}
              </div>

              {/* Camera Selfie Box */}
              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`mx-auto max-h-64 w-full object-cover ${camActive ? "block" : "hidden"}`}
                />
                <canvas ref={canvasRef} className="hidden" />
                {selfieUrl && !camActive && (
                  <img
                    src={selfieUrl}
                    alt="Captured selfie"
                    className="mx-auto max-h-64 w-full object-cover"
                  />
                )}
                {!camActive && !selfieUrl && (
                  <div className="py-8 text-slate-400">
                    <Camera className="mx-auto h-9 w-9 opacity-60" />
                    <p className="mt-2 text-xs">Optional in demo: tap to take live camera selfie</p>
                  </div>
                )}
              </div>
              {camError && <p className="mt-2 text-xs font-semibold text-rose-600">{camError}</p>}

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {camActive ? (
                  <>
                    <button
                      onClick={captureSelfie}
                      className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                    >
                      📸 Snap Selfie
                    </button>
                    <button
                      onClick={stopCamera}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      <CameraOff className="h-3.5 w-3.5" /> Close Camera
                    </button>
                  </>
                ) : (
                  <button
                    onClick={startSelfieCamera}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    <Camera className="h-3.5 w-3.5" /> {selfieUrl ? "Retake Selfie" : "Open Front Camera"}
                  </button>
                )}
              </div>

              {/* Field Visit Toggle */}
              <label className="mt-4 flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5 text-xs font-semibold text-indigo-950">
                <input
                  type="checkbox"
                  checked={isFieldVisit}
                  onChange={(e) => setIsFieldVisit(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                <span>🚗 Field Visit Check-In (Client Site / Outside Office Allowed)</span>
              </label>

              {isFieldVisit ? (
                <input
                  value={fieldNote}
                  onChange={(e) => setFieldNote(e.target.value)}
                  placeholder="Client / Site Name (e.g. Sharma Traders, Malviya Nagar)"
                  className={`mt-2.5 w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                />
              ) : (
                <div className="mt-3 rounded-2xl border border-slate-200/80 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        isInsideFence ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      <MapPin className="h-4 w-4" />
                      {gpsStatus === "checking" ? "Checking GPS..." : gpsLabel}
                    </span>
                    <button
                      onClick={checkLiveGps}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Use My Live GPS
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                    <button
                      onClick={() => {
                        setGpsDistance(28);
                        setGpsStatus("ready");
                        setGpsLabel("Simulated Inside Office (28m)");
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 font-bold ${
                        gpsDistance === 28
                          ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      📍 Simulate Inside Office (28m)
                    </button>
                    <button
                      onClick={() => {
                        setGpsDistance(420);
                        setGpsStatus("ready");
                        setGpsLabel("Simulated Outside Fence (420m)");
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 font-bold ${
                        gpsDistance === 420
                          ? "border-rose-400 bg-rose-50 text-rose-800"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      🚫 Simulate Outside Fence (420m)
                    </button>
                  </div>
                </div>
              )}

              {/* Primary Action Buttons */}
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  onClick={handleLivePunchIn}
                  className="brand-bg rounded-xl py-3.5 text-sm font-extrabold text-white shadow-lg shadow-indigo-500/20"
                >
                  📸 Punch In Now
                </button>
                <button
                  onClick={handleLivePunchOut}
                  className="rounded-xl bg-slate-900 py-3.5 text-sm font-extrabold text-white hover:bg-slate-800"
                >
                  👋 Punch Out{selectedTodayRec?.punchInAt ? "" : " (If In)"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: RECEPTION KIOSK MODE */}
        {tab === "kiosk" && (
          <div className="mx-auto max-w-md space-y-4">
            <div ref={kioskBannerRef} className="scroll-mt-32">
            {kioskBanner && (
              <div
                className={`rounded-3xl border-2 p-5 text-center shadow-xl ${
                  kioskBanner.kind === "ok"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                    : "border-rose-500 bg-rose-50 text-rose-950"
                }`}
              >
                {kioskBanner.kind === "ok" ? (
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                ) : (
                  <AlertTriangle className="mx-auto h-10 w-10 text-rose-600" />
                )}
                <h3 className="mt-2 text-xl font-extrabold">{kioskBanner.title}</h3>
                <p className="mt-0.5 text-xs font-semibold" suppressHydrationWarning>
                  {kioskBanner.message}
                </p>
              </div>
            )}
            </div>

            <div className={`rounded-3xl border p-6 text-center shadow-xl ${surface}`}>
              <p className={`text-[11px] font-bold uppercase tracking-widest ${muted}`}>
                Zero-Hardware Reception Kiosk
              </p>
              <h2 className="mt-1 text-xl font-extrabold">Enter 4-Digit Staff PIN</h2>

              <div className="mt-4 inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold dark:bg-slate-800">
                <button
                  onClick={() => setKioskMode("in")}
                  className={`rounded-lg px-4 py-1.5 ${
                    kioskMode === "in" ? "bg-emerald-600 text-white" : "text-slate-600"
                  }`}
                >
                  Punch In
                </button>
                <button
                  onClick={() => setKioskMode("out")}
                  className={`rounded-lg px-4 py-1.5 ${
                    kioskMode === "out" ? "bg-slate-900 text-white" : "text-slate-600"
                  }`}
                >
                  Punch Out
                </button>
              </div>

              {/* PIN Dots */}
              <div className="mt-5 flex justify-center gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-xl font-extrabold ${
                      kioskPin[i]
                        ? "border-indigo-500 bg-indigo-50 text-indigo-900"
                        : "border-slate-200 bg-slate-50 text-slate-300"
                    }`}
                  >
                    {kioskPin[i] ? "●" : ""}
                  </span>
                ))}
              </div>

              {/* Keypad */}
              <div className="mt-5 grid grid-cols-3 gap-2.5">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"].map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      if (k === "C") {
                        setKioskPin("");
                      } else if (k === "OK") {
                        handleKioskSubmit();
                      } else if (kioskPin.length < 4) {
                        const next = kioskPin + k;
                        setKioskPin(next);
                        if (next.length === 4) {
                          setTimeout(() => handleKioskSubmit(next), 100);
                        }
                      }
                    }}
                    className={`rounded-2xl py-4 text-lg font-extrabold transition active:scale-95 ${
                      k === "OK"
                        ? "brand-bg text-white"
                        : k === "C"
                        ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                        : dark
                        ? "bg-slate-800 text-white hover:bg-slate-700"
                        : "bg-slate-100 text-slate-900 hover:bg-slate-200"
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>

              {/* Demo PIN Hints */}
              <div className="mt-5 flex flex-wrap justify-center gap-1.5 text-[10px]">
                {att.employees.slice(0, 4).map((e) => (
                  <button
                    key={e.id}
                    onClick={() => {
                      setKioskPin(e.pin);
                      handleKioskSubmit(e.pin);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {e.pin} · {e.name.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: LEAVES & SALARY ADVANCE KHATA */}
        {tab === "leaves" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Leaves Panel */}
            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <CalendarDays className="h-5 w-5 text-indigo-600" /> Leave &amp; WFH Approvals
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const d1 = new Date(lvFrom);
                  const d2 = new Date(lvTo);
                  const days = Math.max(
                    1,
                    Math.round((d2.getTime() - d1.getTime()) / 86400000) + 1
                  );
                  submitLeave({
                    employeeId: lvEmpId,
                    type: lvType,
                    fromDate: lvFrom,
                    toDate: lvTo,
                    days,
                    reason: lvReason.trim() || "Personal work",
                  });
                  setLvReason("");
                  showToast("Leave request submitted!");
                }}
                className="mt-4 grid grid-cols-2 gap-2.5 text-xs"
              >
                <select value={lvEmpId} onChange={(e) => setLvEmpId(e.target.value)} className={`rounded-xl border px-3 py-2 ${inputCls}`}>
                  {att.employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
                <select value={lvType} onChange={(e) => setLvType(e.target.value as LeaveType)} className={`rounded-xl border px-3 py-2 ${inputCls}`}>
                  <option>Casual Leave</option>
                  <option>Sick Leave</option>
                  <option>Work From Home</option>
                  <option>Paid Leave</option>
                </select>
                <input type="date" value={lvFrom} onChange={(e) => setLvFrom(e.target.value)} className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input type="date" value={lvTo} onChange={(e) => setLvTo(e.target.value)} className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={lvReason} onChange={(e) => setLvReason(e.target.value)} placeholder="Reason..." className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <button type="submit" className="brand-bg col-span-2 rounded-xl py-2.5 font-bold text-white">
                  + Apply Leave / WFH
                </button>
              </form>

              <div className="mt-5 space-y-2.5">
                {att.leaves.map((lv) => {
                  const emp = att.employees.find((e) => e.id === lv.employeeId);
                  return (
                    <div
                      key={lv.id}
                      className={`rounded-2xl border p-3.5 text-xs ${
                        lv.status === "Pending"
                          ? "border-amber-300 bg-amber-50/70 text-slate-900"
                          : lv.status === "Approved"
                          ? "border-emerald-200 bg-emerald-50/60 text-slate-900"
                          : "border-rose-200 bg-rose-50/60 text-slate-900"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold">
                            {emp?.name || "Staff"} · {lv.type} ({lv.days}d)
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            {lv.fromDate} → {lv.toDate} · {lv.reason}
                          </p>
                        </div>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold shadow-sm">
                          {lv.status}
                        </span>
                      </div>
                      {lv.status === "Pending" && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            onClick={() => {
                              updateLeaveStatus(lv.id, "Approved");
                              showToast(`Approved leave for ${emp?.name}!`);
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            Approve ✓
                          </button>
                          <button
                            onClick={() => {
                              updateLeaveStatus(lv.id, "Rejected");
                              showToast(`Rejected leave for ${emp?.name}.`);
                            }}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                          >
                            Reject ✕
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Staff Advance / Loan Khata */}
            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-extrabold">
                  <Wallet className="h-5 w-5 text-emerald-600" /> Staff Advance Khata
                </h2>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                  ₹{totalPendingAdvances.toLocaleString("en-IN")} due
                </span>
              </div>
              <p className={`mt-1 text-xs ${muted}`}>
                Unsettled advances auto-deduct in Payroll &amp; Salary Slips!
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Math.max(1, Number(advAmt) || 0);
                  if (!amt) return;
                  addAdvance({
                    employeeId: advEmpId,
                    amount: amt,
                    date: today,
                    note: advNote.trim() || "Salary advance",
                  });
                  setAdvAmt("");
                  setAdvNote("");
                  showToast(`₹${amt.toLocaleString("en-IN")} advance logged — auto-deducts in payroll!`);
                }}
                className="mt-4 grid grid-cols-2 gap-2.5 text-xs"
              >
                <select value={advEmpId} onChange={(e) => setAdvEmpId(e.target.value)} className={`rounded-xl border px-3 py-2 ${inputCls}`}>
                  {att.employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
                <input required type="number" min={1} value={advAmt} onChange={(e) => setAdvAmt(e.target.value)} placeholder="Amount (₹) *" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={advNote} onChange={(e) => setAdvNote(e.target.value)} placeholder="Note (e.g. Fuel / Emergency)" className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <button type="submit" className="brand-bg col-span-2 rounded-xl py-2.5 font-bold text-white">
                  + Log Salary Advance
                </button>
              </form>

              <div className="mt-5 space-y-2.5">
                {att.advances.map((adv) => {
                  const emp = att.employees.find((e) => e.id === adv.employeeId);
                  return (
                    <div
                      key={adv.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/70 p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-bold">
                          {emp?.name || "Staff"} —{" "}
                          <span className={adv.deducted ? "text-slate-400 line-through" : "text-rose-600"}>
                            ₹{adv.amount.toLocaleString("en-IN")}
                          </span>
                        </p>
                        <p className={`text-[11px] ${muted}`}>
                          {adv.date} · {adv.note}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleAdvanceDeducted(adv.id)}
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                            adv.deducted
                              ? "bg-slate-100 text-slate-600"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {adv.deducted ? "Settled ✓" : "Mark Settled"}
                        </button>
                        <button
                          onClick={() => deleteAdvance(adv.id)}
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PAYROLL & SALARY SLIPS */}
        {tab === "payroll" && (
          <div className="space-y-5">
            <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${surface}`}>
              <div>
                <p className={`text-xs font-bold uppercase ${muted}`}>
                  Estimated Net Payroll ({today.slice(0, 7)})
                </p>
                <p className="mt-1 text-3xl font-extrabold text-emerald-600">
                  ₹{totalNetPayroll.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={att.applyLateRule}
                    onChange={(e) => setApplyLateRule(e.target.checked)}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  3 Lates = ½ Day Rule
                </label>
                <button
                  onClick={exportPayrollCsv}
                  className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Export Payroll CSV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {payrollList.map((p) => {
                const slipUrl = `${origin || "https://scaleflow-crm-kappa.vercel.app"}/salary-slip/${p.employee.id}`;
                return (
                  <div key={p.employee.id} className={`flex flex-col rounded-2xl border p-5 ${surface}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          {p.employee.code} · {p.employee.department}
                        </span>
                        <h3 className="mt-1.5 text-base font-extrabold">{p.employee.name}</h3>
                        <p className={`text-xs ${muted}`}>
                          Base: ₹{p.baseSalary.toLocaleString("en-IN")} / mo
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-[10px] font-bold uppercase ${muted}`}>Net Payable</p>
                        <p className="text-xl font-extrabold text-emerald-600">
                          ₹{p.netPayable.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200/60 bg-slate-50/70 p-2.5 text-center text-[11px] text-slate-800">
                      <div>
                        <p className="font-semibold text-slate-500">Present</p>
                        <p className="font-extrabold">{p.presentDays}d</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500">Late</p>
                        <p className="font-extrabold text-amber-700">{p.lateCount}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500">Half / OT</p>
                        <p className="font-extrabold">
                          {p.halfDays}d / {p.overtimeHours}h
                        </p>
                      </div>
                    </div>

                    {(p.overtimePay > 0 || p.advanceDeduction > 0 || p.lateDeductionAmount > 0) && (
                      <div className="mt-2.5 space-y-1 text-[11px]">
                        {p.overtimePay > 0 && (
                          <p className="font-semibold text-emerald-700">
                            + Overtime Pay: ₹{p.overtimePay.toLocaleString("en-IN")}
                          </p>
                        )}
                        {p.lateDeductionAmount > 0 && (
                          <p className="font-semibold text-amber-700">
                            − Late Rule ({p.lateDeductionDays}d): ₹{p.lateDeductionAmount.toLocaleString("en-IN")}
                          </p>
                        )}
                        {p.advanceDeduction > 0 && (
                          <p className="font-semibold text-rose-600">
                            − Advance Deducted: ₹{p.advanceDeduction.toLocaleString("en-IN")}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-auto flex gap-2 pt-4">
                      <Link
                        href={`/salary-slip/${p.employee.id}`}
                        target="_blank"
                        className="brand-bg inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-white"
                      >
                        <FileText className="h-3.5 w-3.5" /> Salary Slip
                      </Link>
                      <button
                        onClick={() => {
                          const msg = `Namaste ${p.employee.name} ji! Aapki *${today.slice(0, 7)}* salary slip ready hai.\nPresent: ${p.presentDays}d | Advance Deducted: ₹${p.advanceDeduction.toLocaleString("en-IN")}\n*Net Payable: ₹${p.netPayable.toLocaleString("en-IN")}*\nDownload PDF Slip:\n${slipUrl}`;
                          const phone = p.employee.phone.replace(/\D/g, "").slice(-10);
                          window.open(
                            `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                            "_blank"
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 6: STAFF & BRANCHES */}
        {tab === "staff" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Staff Directory */}
            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Users className="h-5 w-5 text-indigo-600" /> Staff Members ({att.employees.length})
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!eName.trim()) return;
                  const pin = (ePin.replace(/\D/g, "").slice(0, 4) || String(1000 + Math.floor(Math.random() * 8999)));
                  addEmployee({
                    name: eName.trim(),
                    phone: ePhone.trim(),
                    role: eRole.trim() || "Executive",
                    department: eDept,
                    branchId: eBranchId,
                    monthlySalary: Math.max(0, Number(eSalary) || 18000),
                    pin,
                    workMode: eWorkMode,
                  });
                  setEName("");
                  setEPhone("");
                  setERole("");
                  setEPin("");
                  showToast(`Added staff member! Kiosk PIN: ${pin}`);
                }}
                className="mt-4 grid grid-cols-2 gap-2.5 text-xs"
              >
                <input required value={eName} onChange={(e) => setEName(e.target.value)} placeholder="Full Name *" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={ePhone} onChange={(e) => setEPhone(e.target.value)} placeholder="WhatsApp Phone" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={eRole} onChange={(e) => setERole(e.target.value)} placeholder="Role (e.g. Sales)" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={eDept} onChange={(e) => setEDept(e.target.value)} placeholder="Department" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <select value={eBranchId} onChange={(e) => setEBranchId(e.target.value)} className={`rounded-xl border px-3 py-2 ${inputCls}`}>
                  {att.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                <select value={eWorkMode} onChange={(e) => setEWorkMode(e.target.value as WorkMode)} className={`rounded-xl border px-3 py-2 ${inputCls}`}>
                  <option>Office</option>
                  <option>Field</option>
                  <option>Hybrid</option>
                </select>
                <input type="number" value={eSalary} onChange={(e) => setESalary(e.target.value)} placeholder="Monthly Salary ₹" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={ePin} onChange={(e) => setEPin(e.target.value)} placeholder="4-digit PIN (optional)" maxLength={4} className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <button type="submit" className="brand-bg col-span-2 inline-flex items-center justify-center gap-1 rounded-xl py-2.5 font-bold text-white">
                  <Plus className="h-3.5 w-3.5" /> Add Staff Member
                </button>
              </form>

              <div className="mt-5 space-y-2.5">
                {att.employees.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold">
                        {e.name} <span className="font-mono text-[10px] text-indigo-600">PIN {e.pin}</span>
                      </p>
                      <p className={muted}>
                        {e.role} · {e.workMode} · ₹{e.monthlySalary.toLocaleString("en-IN")}/mo
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/salary-slip/${e.id}`}
                        target="_blank"
                        className="rounded-lg border px-2 py-1 text-[10px] font-bold hover:bg-slate-50"
                      >
                        Slip <ExternalLink className="inline h-3 w-3" />
                      </Link>
                      <button
                        onClick={() => {
                          deleteEmployee(e.id);
                          showToast("Employee removed");
                        }}
                        className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Branches & Geo-Fence Locations */}
            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Building2 className="h-5 w-5 text-emerald-600" /> Branches &amp; Geo-Fence Rules
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!bName.trim()) return;
                  addBranch({
                    name: bName.trim(),
                    address: bAddr.trim(),
                    lat: Number(bLat) || 26.9124,
                    lng: Number(bLng) || 75.7873,
                    radiusMeters: Math.max(25, Number(bRadius) || 150),
                    shiftStart: bStart,
                    shiftEnd: bEnd,
                    graceMinutes: Math.max(0, Number(bGrace) || 15),
                  });
                  setBName("");
                  setBAddr("");
                  showToast("New branch & geo-fence added!");
                }}
                className="mt-4 grid grid-cols-2 gap-2.5 text-xs"
              >
                <input required value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Branch Name *" className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={bAddr} onChange={(e) => setBAddr(e.target.value)} placeholder="Address" className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={bLat} onChange={(e) => setBLat(e.target.value)} placeholder="Latitude" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={bLng} onChange={(e) => setBLng(e.target.value)} placeholder="Longitude" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input type="number" value={bRadius} onChange={(e) => setBRadius(e.target.value)} placeholder="Radius (m)" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <button
                  type="button"
                  onClick={() => {
                    if (!navigator.geolocation) {
                      showToast("GPS not available");
                      return;
                    }
                    navigator.geolocation.getCurrentPosition(
                      (p) => {
                        setBLat(p.coords.latitude.toFixed(4));
                        setBLng(p.coords.longitude.toFixed(4));
                        showToast("Filled current GPS coordinates!");
                      },
                      () => showToast("GPS permission denied")
                    );
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 font-bold text-emerald-700"
                >
                  <MapPin className="h-3.5 w-3.5" /> Use My GPS
                </button>
                <input type="time" value={bStart} onChange={(e) => setBStart(e.target.value)} className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input type="time" value={bEnd} onChange={(e) => setBEnd(e.target.value)} className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input type="number" value={bGrace} onChange={(e) => setBGrace(e.target.value)} placeholder="Grace mins" className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <button type="submit" className="brand-bg col-span-2 rounded-xl py-2.5 font-bold text-white">
                  + Add Branch Geo-Fence
                </button>
              </form>

              <div className="mt-5 space-y-2.5">
                {att.branches.map((b) => (
                  <div key={b.id} className="rounded-xl border border-slate-200/70 p-3.5 text-xs">
                    <p className="font-bold">{b.name}</p>
                    <p className={`mt-0.5 ${muted}`}>{b.address}</p>
                    <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                      Radius: {b.radiusMeters}m · Shift: {b.shiftStart}–{b.shiftEnd} (Grace {b.graceMinutes}m)
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
