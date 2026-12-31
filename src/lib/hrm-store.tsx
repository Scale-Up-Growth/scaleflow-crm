"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getIstDate } from "./attendance-store";
import { getSupabaseClient } from "./supabase";
import { useAppStore } from "./store";
import type {
  AccountabilityScore,
  EmployeeAsset,
  ExpenseClaim,
  HrLetter,
  HrmAppState,
  HrmStaffMember,
  HrmTask,
  OnboardingProfile,
  TaskPriority,
  TaskRecurrence,
  TaskStatus,
} from "./hrm-types";

const HRM_STORAGE_KEY = "scaleflow_hrm_v1";

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function isTaskOverdue(task: HrmTask, today = getIstDate(0)): boolean {
  return task.status !== "Completed" && Boolean(task.dueDate) && task.dueDate < today;
}

export function parseHinglishVoiceTask(
  transcript: string,
  staffList: HrmStaffMember[]
): {
  title: string;
  assigneeId: string;
  priority: TaskPriority;
  recurrence: TaskRecurrence;
  dueDate: string;
} {
  const raw = transcript.trim();
  const lower = raw.toLowerCase();

  // Match assignee by first name or full name
  let assigneeId = staffList[0]?.id || "hs-1";
  for (const s of staffList) {
    const first = s.name.split(" ")[0].toLowerCase();
    if (lower.includes(s.name.toLowerCase()) || (first.length >= 3 && lower.includes(first))) {
      assigneeId = s.id;
      break;
    }
  }

  // Priority detection
  let priority: TaskPriority = "Medium";
  if (/(high|urgent|zaroori|jaldi|immediately|asap|priority)/.test(lower)) {
    priority = "High";
  } else if (/(low|baad me|jab time mile|normal)/.test(lower)) {
    priority = "Low";
  }

  // Due date detection (IST)
  let dueDate = getIstDate(0);
  if (/(parso|day after)/.test(lower)) {
    dueDate = getIstDate(2);
  } else if (/(kal|tomorrow)/.test(lower)) {
    dueDate = getIstDate(1);
  } else if (/(aaj|today)/.test(lower)) {
    dueDate = getIstDate(0);
  }

  // Recurrence detection
  let recurrence: TaskRecurrence = "One-Time";
  if (/(daily|roz|har din|everyday|every day)/.test(lower)) {
    recurrence = "Daily";
  } else if (/(weekly|har hafte|every monday|every week|hafte me)/.test(lower)) {
    recurrence = "Weekly";
  } else if (/(monthly|har mahine|every month|mahine ke)/.test(lower)) {
    recurrence = "Monthly";
  }

  // Clean concise title
  let cleaned = raw
    .replace(/\b(ko bol do|ko bolo|ko keh do|please|assign to|tell|remind)\b/gi, " ")
    .replace(/\b(high priority|low priority|urgent|zaroori)\b/gi, " ")
    .replace(/[,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const s of staffList) {
    const first = s.name.split(" ")[0];
    cleaned = cleaned.replace(new RegExp(`^${first}\\s*`, "i"), "").trim();
  }
  cleaned = cleaned.replace(/^(tak|ki|ke|for|to)\s+/i, "").trim();
  const title = cleaned
    ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
    : raw || "Follow up on assigned task";

  return { title, assigneeId, priority, recurrence, dueDate };
}

export function computeAccountabilityScores(
  staff: HrmStaffMember[],
  tasks: HrmTask[]
): AccountabilityScore[] {
  const today = getIstDate(0);
  return staff
    .map((member) => {
      const myTasks = tasks.filter((t) => t.assigneeId === member.id);
      const totalTasks = myTasks.length;
      const completedTasks = myTasks.filter((t) => t.status === "Completed").length;
      const overdueTasks = myTasks.filter((t) => isTaskOverdue(t, today)).length;
      const onTimeTasks = myTasks.filter((t) => {
        if (t.status !== "Completed") return false;
        if (!t.completedAt || !t.dueDate) return true;
        return t.completedAt.slice(0, 10) <= t.dueDate;
      }).length;

      let score = 80;
      if (totalTasks > 0) {
        const completionRatio = completedTasks / totalTasks;
        const onTimeRatio = completedTasks > 0 ? onTimeTasks / completedTasks : 1;
        const overduePenalty = overdueTasks * 12;
        score = Math.round(
          Math.max(15, Math.min(100, completionRatio * 65 + onTimeRatio * 35 - overduePenalty))
        );
      }

      return {
        staff: member,
        totalTasks,
        completedTasks,
        onTimeTasks,
        overdueTasks,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);
}

function buildDefaultHrmState(): HrmAppState {
  const today = getIstDate(0);
  const tomorrow = getIstDate(1);
  const yesterday = getIstDate(-1);
  const nextWeek = getIstDate(5);

  const staff: HrmStaffMember[] = [
    {
      id: "hs-1",
      code: "EMP-101",
      name: "Aarav Verma",
      phone: "9810112233",
      email: "aarav@scaleflow.in",
      role: "Sales Manager",
      department: "Sales",
      monthlySalary: 35000,
      joiningDate: "2025-04-12",
    },
    {
      id: "hs-2",
      code: "EMP-102",
      name: "Priya Sharma",
      phone: "9820223344",
      email: "priya@scaleflow.in",
      role: "Senior Accountant",
      department: "Accounts",
      monthlySalary: 28000,
      joiningDate: "2025-07-01",
    },
    {
      id: "hs-3",
      code: "EMP-103",
      name: "Rohit Meena",
      phone: "9830334455",
      email: "rohit@scaleflow.in",
      role: "Field Executive",
      department: "Sales",
      monthlySalary: 22000,
      joiningDate: "2026-01-15",
    },
    {
      id: "hs-4",
      code: "EMP-104",
      name: "Neha Gupta",
      phone: "9840445566",
      email: "neha@scaleflow.in",
      role: "Marketing Lead",
      department: "Marketing",
      monthlySalary: 30000,
      joiningDate: "2026-09-01",
    },
    {
      id: "hs-5",
      code: "EMP-105",
      name: "Vikram Singh",
      phone: "9850556677",
      email: "vikram@scaleflow.in",
      role: "Warehouse Supervisor",
      department: "Operations",
      monthlySalary: 24000,
      joiningDate: "2025-11-10",
    },
  ];

  const tasks: HrmTask[] = [
    {
      id: "tsk-1",
      title: "Daily Cash Register & UPI Tally",
      description: "Reconcile counter cash, UPI settlements, and send photo in owner group by 8 PM.",
      assigneeId: "hs-2",
      assigneeName: "Priya Sharma",
      assigneePhone: "9820223344",
      priority: "High",
      status: "Completed",
      recurrence: "Daily",
      dueDate: today,
      completedAt: `${today}T10:30:00.000Z`,
      createdAt: `${yesterday}T09:00:00.000Z`,
      whatsappNudgedCount: 0,
    },
    {
      id: "tsk-2",
      title: "Every Monday Warehouse Stock Audit",
      description: "Count top 25 fast-moving SKUs and flag low-stock items.",
      assigneeId: "hs-5",
      assigneeName: "Vikram Singh",
      assigneePhone: "9850556677",
      priority: "Medium",
      status: "In Progress",
      recurrence: "Weekly",
      dueDate: today,
      completedAt: null,
      createdAt: `${yesterday}T08:00:00.000Z`,
      whatsappNudgedCount: 1,
    },
    {
      id: "tsk-3",
      title: "Collect Pending Balance from Gupta Hardware",
      description: "Follow up for ₹48,000 overdue invoice and confirm UPI transfer screenshot.",
      assigneeId: "hs-3",
      assigneeName: "Rohit Meena",
      assigneePhone: "9830334455",
      priority: "High",
      status: "Pending",
      recurrence: "One-Time",
      dueDate: yesterday, // Overdue demo alert!
      completedAt: null,
      createdAt: `${getIstDate(-3)}T07:00:00.000Z`,
      whatsappNudgedCount: 2,
    },
    {
      id: "tsk-4",
      title: "File GSTR-1 Monthly Return",
      description: "Verify all B2B GSTIN invoices before uploading to GST portal.",
      assigneeId: "hs-2",
      assigneeName: "Priya Sharma",
      assigneePhone: "9820223344",
      priority: "High",
      status: "Pending",
      recurrence: "Monthly",
      dueDate: nextWeek,
      completedAt: null,
      createdAt: `${today}T04:00:00.000Z`,
      whatsappNudgedCount: 0,
    },
    {
      id: "tsk-5",
      title: "Close 3 Hot Quotation Follow-ups",
      description: "Call Sharma Modular, Apex Traders, and Metro Decor before 5 PM.",
      assigneeId: "hs-1",
      assigneeName: "Aarav Verma",
      assigneePhone: "9810112233",
      priority: "High",
      status: "Completed",
      recurrence: "Daily",
      dueDate: today,
      completedAt: `${today}T09:15:00.000Z`,
      createdAt: `${today}T03:45:00.000Z`,
      whatsappNudgedCount: 0,
    },
    {
      id: "tsk-6",
      title: "Publish New Year Reel & Meta Ad Creative",
      description: "Export vertical 9:16 video and share ad preview link for owner approval.",
      assigneeId: "hs-4",
      assigneeName: "Neha Gupta",
      assigneePhone: "9840445566",
      priority: "Medium",
      status: "In Progress",
      recurrence: "One-Time",
      dueDate: tomorrow,
      completedAt: null,
      createdAt: `${today}T05:00:00.000Z`,
      whatsappNudgedCount: 0,
    },
  ];

  const assets: EmployeeAsset[] = [
    {
      id: "ast-1",
      employeeId: "hs-4",
      itemName: "MacBook Air M2 (13-inch)",
      serialOrNote: "SN: C02ZQ9X1MD6R",
      issuedOn: "2026-09-02",
      status: "Issued",
    },
    {
      id: "ast-2",
      employeeId: "hs-1",
      itemName: "Office Samsung A55 + Jio SIM",
      serialOrNote: "Number: 9810112233",
      issuedOn: "2025-04-15",
      status: "Issued",
    },
    {
      id: "ast-3",
      employeeId: "hs-3",
      itemName: "Honda Activa 6G (Delivery Bike)",
      serialOrNote: "RJ-14-SK-4821",
      issuedOn: "2026-01-20",
      status: "Issued",
    },
    {
      id: "ast-4",
      employeeId: "hs-5",
      itemName: "Warehouse Barcode Scanner",
      serialOrNote: "Zebra DS2208",
      issuedOn: "2025-11-12",
      status: "Returned",
    },
  ];

  const onboarding: OnboardingProfile[] = [
    {
      employeeId: "hs-1",
      aadhaarVerified: true,
      panVerified: true,
      bankDetailsAdded: true,
      offerSigned: true,
      policyAck: true,
      exitInitiated: false,
    },
    {
      employeeId: "hs-2",
      aadhaarVerified: true,
      panVerified: true,
      bankDetailsAdded: true,
      offerSigned: true,
      policyAck: true,
      exitInitiated: false,
    },
    {
      employeeId: "hs-3",
      aadhaarVerified: true,
      panVerified: false,
      bankDetailsAdded: true,
      offerSigned: true,
      policyAck: false,
      exitInitiated: false,
    },
    {
      employeeId: "hs-4",
      aadhaarVerified: true,
      panVerified: true,
      bankDetailsAdded: false,
      offerSigned: true,
      policyAck: true,
      exitInitiated: false,
    },
    {
      employeeId: "hs-5",
      aadhaarVerified: true,
      panVerified: true,
      bankDetailsAdded: true,
      offerSigned: false,
      policyAck: false,
      exitInitiated: false,
    },
  ];

  const expenses: ExpenseClaim[] = [
    {
      id: "exp-1",
      employeeId: "hs-3",
      category: "Travel / Fuel",
      amount: 1450,
      date: today,
      note: "Petrol for 6 client visits across Vaishali & Malviya Nagar",
      status: "Pending",
    },
    {
      id: "exp-2",
      employeeId: "hs-1",
      category: "Client Meal",
      amount: 850,
      date: yesterday,
      note: "Coffee & lunch with Apex Traders director",
      status: "Pending",
    },
    {
      id: "exp-3",
      employeeId: "hs-2",
      category: "Office Supplies",
      amount: 620,
      date: getIstDate(-3),
      note: "Printer toner cartridge & A4 paper ream",
      status: "Approved",
    },
  ];

  const letters: HrLetter[] = [
    {
      id: "ltr-1",
      type: "Offer Letter",
      employeeId: "hs-4",
      employeeName: "Neha Gupta",
      employeePhone: "9840445566",
      role: "Marketing Lead",
      department: "Marketing",
      monthlySalary: 30000,
      joiningDate: "2026-09-01",
      customNote: "Includes monthly performance incentive based on campaign ROAS.",
      createdAt: "2026-08-25T10:00:00.000Z",
    },
    {
      id: "ltr-2",
      type: "Appointment Letter",
      employeeId: "hs-1",
      employeeName: "Aarav Verma",
      employeePhone: "9810112233",
      role: "Sales Manager",
      department: "Sales",
      monthlySalary: 35000,
      joiningDate: "2025-04-12",
      customNote: "Standard 3-month probation completed successfully.",
      createdAt: "2025-04-12T10:00:00.000Z",
    },
  ];

  return { staff, tasks, assets, onboarding, expenses, letters };
}

export const DEFAULT_HRM_STATE: HrmAppState = buildDefaultHrmState();

interface HrmContextValue {
  hrm: HrmAppState;
  hrmHydrated: boolean;
  addTask: (task: {
    title: string;
    description?: string;
    assigneeId: string;
    priority: TaskPriority;
    recurrence: TaskRecurrence;
    dueDate: string;
  }) => HrmTask;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  nudgeTaskWhatsapp: (id: string) => void;
  deleteTask: (id: string) => void;
  addAsset: (asset: Omit<EmployeeAsset, "id" | "status">) => EmployeeAsset;
  toggleAssetStatus: (id: string) => void;
  deleteAsset: (id: string) => void;
  toggleOnboardingCheck: (
    employeeId: string,
    field: keyof Omit<OnboardingProfile, "employeeId">
  ) => void;
  submitExpense: (claim: Omit<ExpenseClaim, "id" | "status">) => ExpenseClaim;
  updateExpenseStatus: (id: string, status: "Approved" | "Rejected") => void;
  createHrLetter: (letter: Omit<HrLetter, "id" | "createdAt">) => HrLetter;
  deleteHrLetter: (id: string) => void;
  addHrmStaff: (member: Omit<HrmStaffMember, "id" | "code">) => HrmStaffMember;
  resetHrmDemo: () => void;
}

const HrmContext = createContext<HrmContextValue | null>(null);

export function HrmStoreProvider({ children }: { children: React.ReactNode }) {
  const { auth } = useAppStore();
  const [hrm, setHrm] = useState<HrmAppState>(DEFAULT_HRM_STATE);
  const [hrmHydrated, setHrmHydrated] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HRM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<HrmAppState>;
        setHrm((prev) => ({
          ...prev,
          ...parsed,
          staff: Array.isArray(parsed.staff) && parsed.staff.length > 0 ? parsed.staff : prev.staff,
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : prev.tasks,
          assets: Array.isArray(parsed.assets) ? parsed.assets : prev.assets,
          onboarding: Array.isArray(parsed.onboarding) ? parsed.onboarding : prev.onboarding,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : prev.expenses,
          letters: Array.isArray(parsed.letters) ? parsed.letters : prev.letters,
        }));
      }
    } catch {
      // keep defaults
    } finally {
      setHrmHydrated(true);
    }
  }, []);

  // Optional Supabase load
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb || !auth.workspaceId || auth.cloudStatus !== "connected") return;
    sb.from("hrm_workspaces")
      .select("data")
      .eq("workspace_id", auth.workspaceId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data?.data) {
          setHrm((prev) => ({ ...prev, ...(data.data as Partial<HrmAppState>) }));
        }
      });
  }, [auth.workspaceId, auth.cloudStatus]);

  // Persist to localStorage + optional Supabase
  useEffect(() => {
    if (!hrmHydrated) return;
    try {
      window.localStorage.setItem(HRM_STORAGE_KEY, JSON.stringify(hrm));
    } catch {
      // ignore quota
    }
    const sb = getSupabaseClient();
    if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
      void sb
        .from("hrm_workspaces")
        .upsert({
          workspace_id: auth.workspaceId,
          data: hrm,
          updated_at: new Date().toISOString(),
        })
        .then(() => undefined);
    }
  }, [hrm, hrmHydrated, auth.workspaceId, auth.cloudStatus]);

  // Cross-tab instant sync (so /hr-letter/[id] sees newly generated letters immediately)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === HRM_STORAGE_KEY && e.newValue) {
        try {
          setHrm(JSON.parse(e.newValue) as HrmAppState);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addTask = useCallback(
    (input: {
      title: string;
      description?: string;
      assigneeId: string;
      priority: TaskPriority;
      recurrence: TaskRecurrence;
      dueDate: string;
    }): HrmTask => {
      const emp = hrm.staff.find((s) => s.id === input.assigneeId) || hrm.staff[0];
      const created: HrmTask = {
        id: uid("tsk"),
        title: input.title.trim(),
        description: (input.description || "").trim(),
        assigneeId: emp?.id || input.assigneeId,
        assigneeName: emp?.name || "Team Member",
        assigneePhone: emp?.phone || "",
        priority: input.priority,
        status: "Pending",
        recurrence: input.recurrence,
        dueDate: input.dueDate || getIstDate(0),
        completedAt: null,
        createdAt: new Date().toISOString(),
        whatsappNudgedCount: 0,
      };
      setHrm((prev) => ({ ...prev, tasks: [created, ...prev.tasks] }));
      return created;
    },
    [hrm.staff]
  );

  const updateTaskStatus = useCallback((id: string, status: TaskStatus) => {
    setHrm((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              status,
              completedAt: status === "Completed" ? new Date().toISOString() : null,
            }
          : t
      ),
    }));
  }, []);

  const nudgeTaskWhatsapp = useCallback((id: string) => {
    setHrm((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, whatsappNudgedCount: (t.whatsappNudgedCount || 0) + 1 } : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setHrm((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
  }, []);

  const addAsset = useCallback(
    (asset: Omit<EmployeeAsset, "id" | "status">): EmployeeAsset => {
      const created: EmployeeAsset = { ...asset, id: uid("ast"), status: "Issued" };
      setHrm((prev) => ({ ...prev, assets: [created, ...prev.assets] }));
      return created;
    },
    []
  );

  const toggleAssetStatus = useCallback((id: string) => {
    setHrm((prev) => ({
      ...prev,
      assets: prev.assets.map((a) =>
        a.id === id ? { ...a, status: a.status === "Issued" ? "Returned" : "Issued" } : a
      ),
    }));
  }, []);

  const deleteAsset = useCallback((id: string) => {
    setHrm((prev) => ({ ...prev, assets: prev.assets.filter((a) => a.id !== id) }));
  }, []);

  const toggleOnboardingCheck = useCallback(
    (employeeId: string, field: keyof Omit<OnboardingProfile, "employeeId">) => {
      setHrm((prev) => {
        const exists = prev.onboarding.some((o) => o.employeeId === employeeId);
        if (!exists) {
          const blank: OnboardingProfile = {
            employeeId,
            aadhaarVerified: false,
            panVerified: false,
            bankDetailsAdded: false,
            offerSigned: false,
            policyAck: false,
            exitInitiated: false,
            [field]: true,
          };
          return { ...prev, onboarding: [...prev.onboarding, blank] };
        }
        return {
          ...prev,
          onboarding: prev.onboarding.map((o) =>
            o.employeeId === employeeId ? { ...o, [field]: !o[field] } : o
          ),
        };
      });
    },
    []
  );

  const submitExpense = useCallback(
    (claim: Omit<ExpenseClaim, "id" | "status">): ExpenseClaim => {
      const created: ExpenseClaim = { ...claim, id: uid("exp"), status: "Pending" };
      setHrm((prev) => ({ ...prev, expenses: [created, ...prev.expenses] }));
      return created;
    },
    []
  );

  const updateExpenseStatus = useCallback((id: string, status: "Approved" | "Rejected") => {
    setHrm((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, status } : e)),
    }));
  }, []);

  const createHrLetter = useCallback(
    (letter: Omit<HrLetter, "id" | "createdAt">): HrLetter => {
      const created: HrLetter = {
        ...letter,
        id: uid("ltr"),
        createdAt: new Date().toISOString(),
      };
      setHrm((prev) => ({ ...prev, letters: [created, ...prev.letters] }));
      return created;
    },
    []
  );

  const deleteHrLetter = useCallback((id: string) => {
    setHrm((prev) => ({ ...prev, letters: prev.letters.filter((l) => l.id !== id) }));
  }, []);

  const addHrmStaff = useCallback(
    (member: Omit<HrmStaffMember, "id" | "code">): HrmStaffMember => {
      const created: HrmStaffMember = {
        ...member,
        id: uid("hs"),
        code: `EMP-${101 + hrm.staff.length}`,
      };
      setHrm((prev) => ({
        ...prev,
        staff: [...prev.staff, created],
        onboarding: [
          ...prev.onboarding,
          {
            employeeId: created.id,
            aadhaarVerified: false,
            panVerified: false,
            bankDetailsAdded: false,
            offerSigned: false,
            policyAck: false,
            exitInitiated: false,
          },
        ],
      }));
      return created;
    },
    [hrm.staff.length]
  );

  const resetHrmDemo = useCallback(() => {
    setHrm(buildDefaultHrmState());
    try {
      window.localStorage.removeItem(HRM_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <HrmContext.Provider
      value={{
        hrm,
        hrmHydrated,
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
        addHrmStaff,
        resetHrmDemo,
      }}
    >
      {children}
    </HrmContext.Provider>
  );
}

export function useHrmStore(): HrmContextValue {
  const ctx = useContext(HrmContext);
  if (!ctx) throw new Error("useHrmStore must be used inside HrmStoreProvider");
  return ctx;
}
