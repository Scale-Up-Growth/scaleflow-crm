"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  FileText,
  Laptop,
  LayoutDashboard,
  MessageCircle,
  Mic,
  MicOff,
  Moon,
  Plus,
  Receipt,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Trophy,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getIstDate } from "@/lib/attendance-store";
import {
  computeAccountabilityScores,
  isTaskOverdue,
  parseHinglishVoiceTask,
  useHrmStore,
} from "@/lib/hrm-store";
import type {
  ExpenseCategory,
  HrLetterType,
  OnboardingProfile,
  TaskPriority,
  TaskRecurrence,
  TaskStatus,
} from "@/lib/hrm-types";

type HrmTab =
  | "overview"
  | "tasks"
  | "checklists"
  | "letters"
  | "assets"
  | "expenses";

type TaskFilter =
  | "All"
  | "Pending"
  | "In Progress"
  | "Overdue"
  | "Recurring"
  | "Completed";

const SAMPLE_VOICE_NOTE =
  "Priya ko bol do kal 4 baje tak GST return file kare, high priority";

const CHECKLIST_TEMPLATES: Array<{
  title: string;
  description: string;
  recurrence: TaskRecurrence;
  priority: TaskPriority;
}> = [
  {
    title: "Daily Cash Register & UPI Tally",
    description: "Match cash drawer & UPI app totals before closing.",
    recurrence: "Daily",
    priority: "High",
  },
  {
    title: "Every Monday Stock & Inventory Audit",
    description: "Verify top-selling SKUs and flag low stock.",
    recurrence: "Weekly",
    priority: "Medium",
  },
  {
    title: "1st of Month Rent, Electricity & Wi-Fi Bills",
    description: "Confirm all utility payments & store receipts.",
    recurrence: "Monthly",
    priority: "High",
  },
];

const KYC_FIELDS: Array<{
  key: keyof Omit<OnboardingProfile, "employeeId" | "exitInitiated">;
  label: string;
}> = [
  { key: "aadhaarVerified", label: "Aadhaar" },
  { key: "panVerified", label: "PAN" },
  { key: "bankDetailsAdded", label: "Bank" },
  { key: "offerSigned", label: "Offer Signed" },
  { key: "policyAck", label: "Policy Ack" },
];

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function HrmWorkspace() {
  const { state } = useAppStore();
  const {
    hrm,
    addTask,
    updateTaskStatus,
    nudgeTaskWhatsapp,
    deleteTask,
    addAsset,
    toggleAssetStatus,
    deleteAsset,
    toggleOnboardingCheck,
    submitExpense,
    updateExpenseStatus,
    createHrLetter,
    deleteHrLetter,
    resetHrmDemo,
  } = useHrmStore();

  const [tab, setTab] = useState<HrmTab>("overview");
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [digestLang, setDigestLang] = useState<"hinglish" | "english">("hinglish");
  const [origin, setOrigin] = useState("");

  // Task form & voice AI
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("All");
  const [tTitle, setTTitle] = useState("");
  const [tDesc, setTDesc] = useState("");
  const [tAssignee, setTAssignee] = useState(hrm.staff[1]?.id || "hs-2");
  const [tPriority, setTPriority] = useState<TaskPriority>("Medium");
  const [tRecurrence, setTRecurrence] = useState<TaskRecurrence>("One-Time");
  const [tDue, setTDue] = useState(() => getIstDate(1));
  const [listening, setListening] = useState(false);
  const [voicePreview, setVoicePreview] = useState("");

  // HR Letter form
  const [lType, setLType] = useState<HrLetterType>("Offer Letter");
  const [lStaffId, setLStaffId] = useState(hrm.staff[0]?.id || "hs-1");
  const [lNote, setLNote] = useState("");

  // Asset form
  const [aEmpId, setAEmpId] = useState(hrm.staff[0]?.id || "hs-1");
  const [aItem, setAItem] = useState("");
  const [aSerial, setASerial] = useState("");

  // Expense form
  const [exEmpId, setExEmpId] = useState(hrm.staff[2]?.id || "hs-3");
  const [exCat, setExCat] = useState<ExpenseCategory>("Travel / Fuel");
  const [exAmt, setExAmt] = useState("");
  const [exNote, setExNote] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const today = getIstDate(0);
  const completedCount = hrm.tasks.filter((t) => t.status === "Completed").length;
  const overdueTasks = useMemo(
    () => hrm.tasks.filter((t) => isTaskOverdue(t, today)),
    [hrm.tasks, today]
  );
  const recurringTasks = useMemo(
    () => hrm.tasks.filter((t) => t.recurrence !== "One-Time"),
    [hrm.tasks]
  );
  const pendingExpenses = hrm.expenses.filter((e) => e.status === "Pending");
  const pendingExpenseAmt = pendingExpenses.reduce((s, e) => s + e.amount, 0);
  const approvedExpenseAmt = hrm.expenses
    .filter((e) => e.status === "Approved")
    .reduce((s, e) => s + e.amount, 0);

  const scoreboard = useMemo(
    () => computeAccountabilityScores(hrm.staff, hrm.tasks),
    [hrm.staff, hrm.tasks]
  );
  const teamAvgScore = scoreboard.length
    ? Math.round(scoreboard.reduce((s, r) => s + r.score, 0) / scoreboard.length)
    : 0;

  const filteredTasks = useMemo(() => {
    return hrm.tasks.filter((t) => {
      if (taskFilter === "Pending") return t.status === "Pending";
      if (taskFilter === "In Progress") return t.status === "In Progress";
      if (taskFilter === "Completed") return t.status === "Completed";
      if (taskFilter === "Overdue") return isTaskOverdue(t, today);
      if (taskFilter === "Recurring") return t.recurrence !== "One-Time";
      return true;
    });
  }, [hrm.tasks, taskFilter, today]);

  const applyParsedVoice = (transcript: string) => {
    setVoicePreview(transcript);
    const parsed = parseHinglishVoiceTask(transcript, hrm.staff);
    setTTitle(parsed.title);
    setTAssignee(parsed.assigneeId);
    setTPriority(parsed.priority);
    setTRecurrence(parsed.recurrence);
    setTDue(parsed.dueDate);
    showToast("Voice note parsed! Form auto-filled ✓");
  };

  const startVoiceListen = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      applyParsedVoice(SAMPLE_VOICE_NOTE);
      return;
    }
    try {
      const rec = new SR();
      rec.lang = "en-IN";
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (event) => {
        const txt = event.results?.[0]?.[0]?.transcript || "";
        if (txt) applyParsedVoice(txt);
      };
      rec.onerror = () => {
        setListening(false);
        showToast("Mic blocked — tap 'Try Sample Voice' instead!");
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      applyParsedVoice(SAMPLE_VOICE_NOTE);
    }
  };

  const digestText = useMemo(() => {
    const overdueNames = overdueTasks.map((t) => `${t.title} (${t.assigneeName})`);
    const star = scoreboard[0];
    if (digestLang === "hinglish") {
      return `Good Evening! Aaj (${today}) ${state.brand.brandName} Team Task Digest:\n✅ Done: ${completedCount}/${hrm.tasks.length}\n🚨 Overdue: ${overdueTasks.length}${overdueNames.length ? ` — ${overdueNames.join(", ")}` : ""}\n🔁 Recurring SOPs: ${recurringTasks.length}\n🏆 Top Performer: ${star ? `${star.staff.name} (${star.score}%)` : "—"}\n🧾 Pending Expense Claims: ${pendingExpenses.length} (₹${pendingExpenseAmt.toLocaleString("en-IN")})`;
    }
    return `${state.brand.brandName} 7 PM Daily Task Digest (${today}):\n• Completed: ${completedCount}/${hrm.tasks.length}\n• Overdue Tasks: ${overdueTasks.length}${overdueNames.length ? ` — ${overdueNames.join(", ")}` : ""}\n• Recurring Checklists: ${recurringTasks.length}\n• Top Performer: ${star ? `${star.staff.name} (${star.score}%)` : "—"}\n• Pending Expenses: ${pendingExpenses.length} (₹${pendingExpenseAmt.toLocaleString("en-IN")})`;
  }, [
    digestLang,
    today,
    state.brand.brandName,
    completedCount,
    hrm.tasks.length,
    overdueTasks,
    recurringTasks.length,
    scoreboard,
    pendingExpenses.length,
    pendingExpenseAmt,
  ]);

  const sendWhatsAppNudge = (taskId: string, name: string, phone: string, title: string, due: string) => {
    nudgeTaskWhatsapp(taskId);
    const msg = `Namaste ${name} ji! Task Reminder:\n*${title}*\nDue Date: ${due}\nComplete hone par update bhej dijiye. — ${state.brand.brandName}`;
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    window.open(
      `https://wa.me/${cleanPhone ? `91${cleanPhone}` : ""}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
    showToast(`WhatsApp nudge logged for ${name}!`);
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
                <ClipboardCheck className="h-4 w-4" />
              </span>
              <div className="leading-none">
                <span className="block text-sm font-extrabold">
                  {state.brand.brandName} · HRM &amp; Tasks
                </span>
                <span className={`text-[10px] font-medium ${muted}`}>
                  Voice Tasks · Checklists · HR Letters · Assets
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold lg:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Sales CRM ↗
            </Link>
            <Link
              href="/qr-app"
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold lg:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              QR Check-In ↗
            </Link>
            <Link
              href="/attendance-app"
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold md:inline-flex ${
                dark ? "border-slate-700 text-slate-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Attendance ↗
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
                resetHrmDemo();
                setVoicePreview("");
                showToast("HRM & Tasks demo data reset!");
              }}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:text-rose-600 dark:border-slate-700"
              title="Reset Demo Data"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Thumb-Swipeable Tabs */}
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {(
            [
              { id: "overview", label: "Overview & Digest", icon: LayoutDashboard },
              { id: "tasks", label: `Tasks & Voice AI (${hrm.tasks.length})`, icon: Mic },
              { id: "checklists", label: `Recurring (${recurringTasks.length})`, icon: Repeat },
              { id: "letters", label: `HR Letters (${hrm.letters.length})`, icon: FileText },
              { id: "assets", label: "Assets & Onboarding", icon: Laptop },
              {
                id: "expenses",
                label: `Expenses${pendingExpenses.length ? ` (${pendingExpenses.length})` : ""}`,
                icon: Receipt,
              },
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
        {/* TAB 1: OVERVIEW & 7 PM DIGEST */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Total Tasks</p>
                <p className="mt-1.5 text-2xl font-extrabold">{hrm.tasks.length}</p>
                <p className={`mt-1 text-xs ${muted}`}>{recurringTasks.length} recurring SOPs</p>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Completed</p>
                <p className="mt-1.5 text-2xl font-extrabold text-emerald-600">{completedCount}</p>
                <p className={`mt-1 text-xs ${muted}`}>
                  {hrm.tasks.length ? Math.round((completedCount / hrm.tasks.length) * 100) : 0}% done
                </p>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Overdue Alerts</p>
                <p className="mt-1.5 text-2xl font-extrabold text-rose-600">{overdueTasks.length}</p>
                <button
                  onClick={() => {
                    setTaskFilter("Overdue");
                    setTab("tasks");
                  }}
                  className="mt-1 text-xs font-bold text-rose-600 hover:underline"
                >
                  {overdueTasks.length > 0 ? "Nudge on WhatsApp →" : "Zero overdue ✓"}
                </button>
              </div>
              <div className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Pending Expenses</p>
                <p className="mt-1.5 text-2xl font-extrabold text-amber-600">
                  ₹{pendingExpenseAmt.toLocaleString("en-IN")}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>{pendingExpenses.length} awaiting approval</p>
              </div>
              <div className={`col-span-2 rounded-2xl border p-4 sm:p-5 lg:col-span-1 ${surface}`}>
                <p className={`text-[11px] font-semibold uppercase ${muted}`}>Team Avg Score</p>
                <p className="mt-1.5 text-2xl font-extrabold text-indigo-600">{teamAvgScore}%</p>
                <p className={`mt-1 text-xs ${muted}`}>Live accountability</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Accountability Scoreboard */}
              <div className={`rounded-2xl border p-5 sm:p-6 lg:col-span-2 ${surface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-lg font-extrabold">
                      <Trophy className="h-5 w-5 text-amber-500" /> Live Accountability Scoreboard
                    </h2>
                    <p className={`text-xs ${muted}`}>
                      Auto-calculated from on-time completions &amp; overdue penalties (0–100%)
                    </p>
                  </div>
                  <button
                    onClick={() => setTab("tasks")}
                    className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <Mic className="h-3.5 w-3.5" /> Assign Voice Task
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {scoreboard.map((row, idx) => (
                    <div
                      key={row.staff.id}
                      className={`rounded-2xl border p-4 ${
                        dark ? "border-slate-800 bg-slate-950/50" : "border-slate-200/80 bg-slate-50/50"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                              idx === 0
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div>
                            <p className="text-sm font-bold">
                              {row.staff.name}{" "}
                              <span className={`text-[11px] font-medium ${muted}`}>
                                · {row.staff.role}
                              </span>
                            </p>
                            <p className={`text-[11px] ${muted}`}>
                              {row.completedTasks}/{row.totalTasks} done
                              {row.overdueTasks > 0 ? ` · ${row.overdueTasks} overdue` : " · On track"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              row.score >= 80
                                ? "bg-emerald-50 text-emerald-700"
                                : row.score >= 55
                                ? "bg-amber-50 text-amber-800"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {row.score >= 80
                              ? "Star Performer"
                              : row.score >= 55
                              ? "Steady"
                              : "Needs Attention"}
                          </span>
                          <span className="text-lg font-extrabold">{row.score}%</span>
                        </div>
                      </div>
                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            row.score >= 80
                              ? "bg-emerald-500"
                              : row.score >= 55
                              ? "bg-amber-500"
                              : "bg-rose-500"
                          }`}
                          style={{ width: `${row.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 7 PM Owner Daily Task Digest */}
              <div className={`h-fit rounded-2xl border p-5 sm:p-6 ${surface}`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold">7 PM Owner Digest</h2>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold dark:bg-slate-800">
                    <button
                      onClick={() => setDigestLang("hinglish")}
                      className={`rounded-md px-2 py-1 ${
                        digestLang === "hinglish" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                      }`}
                    >
                      Hinglish
                    </button>
                    <button
                      onClick={() => setDigestLang("english")}
                      className={`rounded-md px-2 py-1 ${
                        digestLang === "english" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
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
                  {digestText}
                </pre>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(digestText);
                      showToast("7 PM Task Digest copied!");
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                  <button
                    onClick={() => {
                      window.open(
                        `https://wa.me/?text=${encodeURIComponent(digestText)}`,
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

        {/* TAB 2: TASKS & HINGLISH VOICE-TO-TASK */}
        {tab === "tasks" && (
          <div className="space-y-6">
            {/* Voice-to-Task Banner */}
            <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-emerald-50/60 p-5 text-slate-900 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                    ₹0 Free Voice AI
                  </span>
                  <h2 className="mt-1.5 text-lg font-extrabold">
                    Hinglish Voice-to-Task Delegation
                  </h2>
                  <p className="text-xs text-slate-600">
                    Bolo: &ldquo;Priya ko bol do kal 4 baje tak GST return file kare, high priority&rdquo;
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={listening ? () => setListening(false) : startVoiceListen}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow ${
                      listening ? "bg-rose-600 animate-pulse" : "brand-bg"
                    }`}
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {listening ? "Listening..." : "Speak Task"}
                  </button>
                  <button
                    onClick={() => applyParsedVoice(SAMPLE_VOICE_NOTE)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                  >
                    Try Sample Voice 🎙
                  </button>
                </div>
              </div>
              {voicePreview && (
                <p className="mt-3 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs text-slate-700">
                  <strong>Heard:</strong> &ldquo;{voicePreview}&rdquo; → Auto-filled below!
                </p>
              )}

              {/* Quick Add Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!tTitle.trim()) return;
                  const created = addTask({
                    title: tTitle.trim(),
                    description: tDesc.trim(),
                    assigneeId: tAssignee,
                    priority: tPriority,
                    recurrence: tRecurrence,
                    dueDate: tDue,
                  });
                  setTTitle("");
                  setTDesc("");
                  setVoicePreview("");
                  showToast(`Task assigned to ${created.assigneeName}!`);
                }}
                className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-6"
              >
                <input
                  required
                  value={tTitle}
                  onChange={(e) => setTTitle(e.target.value)}
                  placeholder="Task title *"
                  className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-semibold text-slate-900"
                />
                <select
                  value={tAssignee}
                  onChange={(e) => setTAssignee(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-semibold text-slate-900"
                >
                  {hrm.staff.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <select
                  value={tPriority}
                  onChange={(e) => setTPriority(e.target.value as TaskPriority)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-semibold text-slate-900"
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
                <select
                  value={tRecurrence}
                  onChange={(e) => setTRecurrence(e.target.value as TaskRecurrence)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-semibold text-slate-900"
                >
                  <option>One-Time</option>
                  <option>Daily</option>
                  <option>Weekly</option>
                  <option>Monthly</option>
                </select>
                <input
                  type="date"
                  value={tDue}
                  onChange={(e) => setTDue(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900"
                />
                <input
                  value={tDesc}
                  onChange={(e) => setTDesc(e.target.value)}
                  placeholder="Optional instruction / notes..."
                  className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 sm:col-span-4"
                />
                <button
                  type="submit"
                  className="brand-bg col-span-2 inline-flex items-center justify-center gap-1 rounded-xl py-2.5 font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Assign Task
                </button>
              </form>
            </div>

            {/* Filter Chips */}
            <div className="flex flex-wrap gap-2">
              {(["All", "Pending", "In Progress", "Overdue", "Recurring", "Completed"] as TaskFilter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setTaskFilter(f)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    taskFilter === f
                      ? "bg-slate-900 text-white"
                      : dark
                      ? "bg-slate-800 text-slate-300"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Task Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTasks.map((t) => {
                const overdue = isTaskOverdue(t, today);
                return (
                  <div
                    key={t.id}
                    className={`flex flex-col rounded-2xl border p-5 ${surface} ${
                      overdue ? "border-rose-400 ring-2 ring-rose-100" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          t.priority === "High"
                            ? "bg-rose-50 text-rose-700"
                            : t.priority === "Medium"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {t.priority}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {t.recurrence !== "One-Time" && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            🔁 {t.recurrence}
                          </span>
                        )}
                        {overdue && (
                          <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            Overdue
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className={`mt-2.5 text-base font-extrabold ${t.status === "Completed" ? "line-through opacity-60" : ""}`}>
                      {t.title}
                    </h3>
                    {t.description && (
                      <p className={`mt-1 text-xs ${muted}`}>{t.description}</p>
                    )}
                    <p className={`mt-2.5 text-[11px] font-semibold ${muted}`} suppressHydrationWarning>
                      👤 {t.assigneeName} · Due: {t.dueDate}
                      {t.whatsappNudgedCount > 0 ? ` · Nudged ${t.whatsappNudgedCount}×` : ""}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                      <select
                        value={t.status}
                        onChange={(e) => {
                          const st = e.target.value as TaskStatus;
                          updateTaskStatus(t.id, st);
                          showToast(`Task marked ${st}!`);
                        }}
                        className={`flex-1 rounded-xl border px-2.5 py-2 text-xs font-bold ${
                          t.status === "Completed"
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                            : inputCls
                        }`}
                      >
                        <option>Pending</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                      </select>
                      <button
                        onClick={() =>
                          sendWhatsAppNudge(
                            t.id,
                            t.assigneeName,
                            t.assigneePhone,
                            t.title,
                            t.dueDate
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        title="Send WhatsApp Reminder"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Nudge
                      </button>
                      <button
                        onClick={() => {
                          deleteTask(t.id);
                          showToast("Task deleted");
                        }}
                        className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:text-rose-600 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: RECURRING CHECKLISTS */}
        {tab === "checklists" && (
          <div className="space-y-6">
            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <h2 className="text-lg font-extrabold">1-Click SOP Checklist Templates</h2>
              <p className={`text-xs ${muted}`}>
                Repeat Daily, Weekly, or Monthly tasks automatically so staff never say &ldquo;bhool gaya sir&rdquo;.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                {CHECKLIST_TEMPLATES.map((tpl) => (
                  <div key={tpl.title} className="flex flex-col rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 text-slate-900">
                    <span className="w-fit rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                      🔁 {tpl.recurrence} · {tpl.priority}
                    </span>
                    <p className="mt-2 text-sm font-extrabold">{tpl.title}</p>
                    <p className="mt-1 text-xs text-slate-600">{tpl.description}</p>
                    <button
                      onClick={() => {
                        addTask({
                          title: tpl.title,
                          description: tpl.description,
                          assigneeId: hrm.staff[0]?.id || "hs-1",
                          priority: tpl.priority,
                          recurrence: tpl.recurrence,
                          dueDate: today,
                        });
                        showToast(`Added "${tpl.title}" recurring checklist!`);
                      }}
                      className="brand-bg mt-auto rounded-xl px-3 py-2 pt-2 text-xs font-bold text-white"
                      style={{ marginTop: "12px" }}
                    >
                      + Add to Active SOPs
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recurringTasks.map((t) => (
                <div key={t.id} className={`flex flex-col rounded-2xl border p-5 ${surface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      🔁 {t.recurrence}
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        t.status === "Completed" ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      ● {t.status}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-extrabold">{t.title}</h3>
                  <p className={`mt-1 text-xs ${muted}`}>
                    Assigned: {t.assigneeName} · Due: {t.dueDate}
                  </p>
                  <div className="mt-auto flex gap-2 pt-4">
                    {t.status !== "Completed" ? (
                      <button
                        onClick={() => {
                          updateTaskStatus(t.id, "Completed");
                          showToast("Checklist marked Done Today ✓");
                        }}
                        className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Done Today ✓
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          updateTaskStatus(t.id, "Pending");
                          showToast("Reset checklist for next cycle!");
                        }}
                        className="flex-1 rounded-xl border border-slate-300 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Reset Next Cycle
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: 1-CLICK PRINTABLE HR LETTERS */}
        {tab === "letters" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`h-fit rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${surface}`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <FileText className="h-5 w-5 text-indigo-600" /> Generate HR Letter PDF
              </h2>
              <p className={`mt-1 text-xs ${muted}`}>
                10-second formal letterhead with {state.brand.legalEntity} details.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const emp = hrm.staff.find((s) => s.id === lStaffId) || hrm.staff[0];
                  if (!emp) return;
                  createHrLetter({
                    type: lType,
                    employeeId: emp.id,
                    employeeName: emp.name,
                    employeePhone: emp.phone,
                    role: emp.role,
                    department: emp.department,
                    monthlySalary: emp.monthlySalary,
                    joiningDate: emp.joiningDate,
                    customNote: lNote.trim(),
                  });
                  setLNote("");
                  showToast(`${lType} generated for ${emp.name}!`);
                }}
                className="mt-4 space-y-3 text-xs"
              >
                <div>
                  <label className="mb-1 block font-bold text-slate-500">Letter Type</label>
                  <select
                    value={lType}
                    onChange={(e) => setLType(e.target.value as HrLetterType)}
                    className={`w-full rounded-xl border px-3 py-2.5 font-semibold ${inputCls}`}
                  >
                    <option>Offer Letter</option>
                    <option>Appointment Letter</option>
                    <option>Experience Letter</option>
                    <option>Warning Notice</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-500">Select Staff</label>
                  <select
                    value={lStaffId}
                    onChange={(e) => setLStaffId(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2.5 font-semibold ${inputCls}`}
                  >
                    {hrm.staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role} · ₹{s.monthlySalary.toLocaleString("en-IN")})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-500">
                    Custom Clause / Note (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={lNote}
                    onChange={(e) => setLNote(e.target.value)}
                    placeholder="e.g. Includes 3-month probation / travel allowance..."
                    className={`w-full rounded-xl border px-3 py-2 ${inputCls}`}
                  />
                </div>
                <button
                  type="submit"
                  className="brand-bg w-full rounded-xl py-3 text-sm font-bold text-white"
                >
                  + Generate Printable Letter
                </button>
              </form>
            </div>

            <div className="space-y-3 lg:col-span-7">
              {hrm.letters.map((ltr) => {
                const letterUrl = `${origin || "https://scaleflow-crm-kappa.vercel.app"}/hr-letter/${ltr.id}`;
                return (
                  <div key={ltr.id} className={`rounded-2xl border p-5 ${surface}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            ltr.type === "Warning Notice"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {ltr.type}
                        </span>
                        <h3 className="mt-1.5 text-base font-extrabold">{ltr.employeeName}</h3>
                        <p className={`text-xs ${muted}`}>
                          {ltr.role} · {ltr.department} · ₹{ltr.monthlySalary.toLocaleString("en-IN")}/mo
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/hr-letter/${ltr.id}`}
                          target="_blank"
                          className="brand-bg inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Open / Print PDF
                        </Link>
                        <button
                          onClick={() => {
                            const msg = `Namaste ${ltr.employeeName} ji! Aapka *${ltr.type}* (${state.brand.brandName}) ready hai:\n${letterUrl}`;
                            const phone = ltr.employeePhone.replace(/\D/g, "").slice(-10);
                            window.open(
                              `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(msg)}`,
                              "_blank"
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                        </button>
                        <button
                          onClick={() => {
                            deleteHrLetter(ltr.id);
                            showToast("Letter removed");
                          }}
                          className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:text-rose-600 dark:border-slate-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: ASSETS & KYC ONBOARDING */}
        {tab === "assets" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Company Assets & Exit Handover */}
            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Laptop className="h-5 w-5 text-indigo-600" /> Company Asset Tracker
              </h2>
              <p className={`mt-1 text-xs ${muted}`}>
                Track Laptop, Phone, SIM, Bike — never lose company gear on staff exit!
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!aItem.trim()) return;
                  addAsset({
                    employeeId: aEmpId,
                    itemName: aItem.trim(),
                    serialOrNote: aSerial.trim(),
                    issuedOn: today,
                  });
                  setAItem("");
                  setASerial("");
                  showToast("Asset issued to staff member!");
                }}
                className="mt-4 grid grid-cols-2 gap-2.5 text-xs"
              >
                <select value={aEmpId} onChange={(e) => setAEmpId(e.target.value)} className={`rounded-xl border px-3 py-2 ${inputCls}`}>
                  {hrm.staff.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <input required value={aItem} onChange={(e) => setAItem(e.target.value)} placeholder="Item (e.g. Dell Laptop) *" className={`rounded-xl border px-3 py-2 ${inputCls}`} />
                <input value={aSerial} onChange={(e) => setASerial(e.target.value)} placeholder="Serial / SIM / Bike No." className={`col-span-2 rounded-xl border px-3 py-2 ${inputCls}`} />
                <button type="submit" className="brand-bg col-span-2 rounded-xl py-2.5 font-bold text-white">
                  + Issue Asset
                </button>
              </form>

              <div className="mt-5 space-y-2.5">
                {hrm.assets.map((ast) => {
                  const emp = hrm.staff.find((s) => s.id === ast.employeeId);
                  return (
                    <div
                      key={ast.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/70 p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-bold">{ast.itemName}</p>
                        <p className={muted}>
                          👤 {emp?.name || "Staff"} {ast.serialOrNote ? `· ${ast.serialOrNote}` : ""} · Issued {ast.issuedOn}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            toggleAssetStatus(ast.id);
                            showToast(
                              ast.status === "Issued" ? "Asset marked Returned ✓" : "Asset marked Issued"
                            );
                          }}
                          className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${
                            ast.status === "Issued"
                              ? "bg-amber-50 text-amber-800 hover:bg-emerald-50 hover:text-emerald-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {ast.status === "Issued" ? "Mark Returned ✓" : "Returned ✓"}
                        </button>
                        <button
                          onClick={() => deleteAsset(ast.id)}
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

            {/* Employee KYC & Onboarding Vault */}
            <div className={`rounded-2xl border p-5 sm:p-6 ${surface}`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <ShieldCheck className="h-5 w-5 text-emerald-600" /> KYC &amp; Onboarding Checklist
              </h2>
              <p className={`mt-1 text-xs ${muted}`}>
                1-tap verification tracking + Exit Handover clearance alert.
              </p>

              <div className="mt-4 space-y-3">
                {hrm.staff.map((emp) => {
                  const prof = hrm.onboarding.find((o) => o.employeeId === emp.id) || {
                    employeeId: emp.id,
                    aadhaarVerified: false,
                    panVerified: false,
                    bankDetailsAdded: false,
                    offerSigned: false,
                    policyAck: false,
                    exitInitiated: false,
                  };
                  const doneCnt = KYC_FIELDS.filter((f) => prof[f.key]).length;
                  const pct = Math.round((doneCnt / KYC_FIELDS.length) * 100);
                  const unreturned = hrm.assets.filter(
                    (a) => a.employeeId === emp.id && a.status === "Issued"
                  ).length;

                  return (
                    <div key={emp.id} className="rounded-2xl border border-slate-200/70 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold">
                            {emp.name} <span className={`font-normal ${muted}`}>· {emp.role}</span>
                          </p>
                          {unreturned > 0 && (
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-amber-700">
                              <AlertTriangle className="h-3 w-3" /> {unreturned} asset(s) to collect on exit
                            </p>
                          )}
                        </div>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                          {pct}% Complete
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {KYC_FIELDS.map((f) => (
                          <button
                            key={f.key}
                            onClick={() => toggleOnboardingCheck(emp.id, f.key)}
                            className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                              prof[f.key]
                                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                            }`}
                          >
                            {prof[f.key] ? "✓ " : ""}{f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: STAFF EXPENSE & TRAVEL CLAIMS */}
        {tab === "expenses" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`h-fit rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${surface}`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Receipt className="h-5 w-5 text-emerald-600" /> Submit Expense Claim
              </h2>
              <p className={`mt-1 text-xs ${muted}`}>
                Petrol, hotel, client lunch, or office bill reimbursements.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Math.max(1, Number(exAmt) || 0);
                  if (!amt) return;
                  submitExpense({
                    employeeId: exEmpId,
                    category: exCat,
                    amount: amt,
                    date: today,
                    note: exNote.trim() || exCat,
                  });
                  setExAmt("");
                  setExNote("");
                  showToast(`Expense claim of ₹${amt.toLocaleString("en-IN")} submitted!`);
                }}
                className="mt-4 space-y-3 text-xs"
              >
                <select value={exEmpId} onChange={(e) => setExEmpId(e.target.value)} className={`w-full rounded-xl border px-3 py-2.5 font-semibold ${inputCls}`}>
                  {hrm.staff.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <select value={exCat} onChange={(e) => setExCat(e.target.value as ExpenseCategory)} className={`w-full rounded-xl border px-3 py-2.5 font-semibold ${inputCls}`}>
                  <option>Travel / Fuel</option>
                  <option>Client Meal</option>
                  <option>Office Supplies</option>
                  <option>Hotel / Stay</option>
                  <option>Other</option>
                </select>
                <input required type="number" min={1} value={exAmt} onChange={(e) => setExAmt(e.target.value)} placeholder="Claim Amount (₹) *" className={`w-full rounded-xl border px-3 py-2.5 font-bold ${inputCls}`} />
                <input value={exNote} onChange={(e) => setExNote(e.target.value)} placeholder="Details / bill note..." className={`w-full rounded-xl border px-3 py-2.5 ${inputCls}`} />
                <button type="submit" className="brand-bg w-full rounded-xl py-3 text-sm font-bold text-white">
                  + Submit Claim
                </button>
              </form>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-2 gap-3">
                <div className={`rounded-2xl border p-4 ${surface}`}>
                  <p className={`text-[11px] font-bold uppercase ${muted}`}>Pending Approval</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-600">
                    ₹{pendingExpenseAmt.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className={`rounded-2xl border p-4 ${surface}`}>
                  <p className={`text-[11px] font-bold uppercase ${muted}`}>Approved Total</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-600">
                    ₹{approvedExpenseAmt.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {hrm.expenses.map((ex) => {
                const emp = hrm.staff.find((s) => s.id === ex.employeeId);
                return (
                  <div
                    key={ex.id}
                    className={`rounded-2xl border p-4 text-xs ${
                      ex.status === "Pending"
                        ? "border-amber-300 bg-amber-50/60 text-slate-900"
                        : ex.status === "Approved"
                        ? "border-emerald-200 bg-emerald-50/60 text-slate-900"
                        : "border-rose-200 bg-rose-50/60 text-slate-900"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold">
                          {emp?.name || "Staff"} — ₹{ex.amount.toLocaleString("en-IN")}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {ex.category} · {ex.date} · {ex.note}
                        </p>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold shadow-sm">
                        {ex.status}
                      </span>
                    </div>
                    {ex.status === "Pending" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            updateExpenseStatus(ex.id, "Approved");
                            showToast(`Approved ₹${ex.amount.toLocaleString("en-IN")} for ${emp?.name}!`);
                          }}
                          className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          Approve ✓
                        </button>
                        <button
                          onClick={() => {
                            updateExpenseStatus(ex.id, "Rejected");
                            showToast(`Rejected claim for ${emp?.name}.`);
                          }}
                          className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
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
        )}
      </main>
    </div>
  );
}
