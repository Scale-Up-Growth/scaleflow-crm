"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Flame,
  LayoutDashboard,
  LayoutGrid,
  List,
  MessageCircle,
  Mic,
  Moon,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Upload,
  Users,
  Webhook,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import {
  computeLeadScore,
  daysSince,
  fillWhatsAppTemplate,
  formatDateTime,
  formatINR,
  formatShortDate,
  generateOwnerDigest,
  generateWhatsAppReply,
  isOverdue,
  isToday,
  LEAD_STAGES,
  WHATSAPP_QUICK_TEMPLATES,
} from "@/lib/helpers";
import type { IndustryPreset, Lead, LeadSource, LeadStage } from "@/lib/types";
import { VoiceLeadModal } from "./VoiceLeadModal";
import { SmartPasteModal } from "./SmartPasteModal";
import { QuoteModal } from "./QuoteModal";

type WorkspaceTab =
  | "dashboard"
  | "pipeline"
  | "calling"
  | "whatsapp"
  | "quotes"
  | "team"
  | "integrations";

type QuickFilter = "all" | "hot" | "overdue" | "today" | "stuck";

function makeOffsetIso(hoursOffset: number, forceHour?: number): string {
  const d = new Date(Date.now() + hoursOffset * 3600000);
  if (forceHour !== undefined) d.setHours(forceHour, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function CrmWorkspace() {
  const {
    state,
    auth,
    signOut,
    addLead,
    updateLead,
    deleteLead,
    addLeadActivity,
    importLeadsCsv,
    setRoundRobinEnabled,
    setWhatsappSettings,
    createQuotation,
    switchIndustryPreset,
    addTeamMember,
    removeTeamMember,
    setMonthlyTarget,
    updateMetaAdsConfig,
    sendMetaCapiSignal,
    clearMetaLogs,
  } = useAppStore();

  const [tab, setTab] = useState<WorkspaceTab>("dashboard");
  const [dark, setDark] = useState(false);
  const [pipelineView, setPipelineView] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("All");
  const [repFilter, setRepFilter] = useState<string>("All");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [dragLeadId, setDragLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);

  const [digestLang, setDigestLang] = useState<"hinglish" | "english">("hinglish");
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(String(state.monthlyTarget || 1000000));

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState("");

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Add lead form
  const [newName, setNewName] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newValue, setNewValue] = useState(50000);
  const [newSource, setNewSource] = useState<LeadSource>("Manual");
  const [newStage, setNewStage] = useState<LeadStage>("New Lead");
  const [newFollowUp, setNewFollowUp] = useState(() => makeOffsetIso(24, 11));
  const [newNotes, setNewNotes] = useState("");

  // Calling queue index
  const [callIdx, setCallIdx] = useState(0);

  // WhatsApp reply writer
  const [waLeadId, setWaLeadId] = useState(state.leads[0]?.id || "");
  const [waTone, setWaTone] = useState<"polite" | "value" | "urgent">("polite");
  const [waLang, setWaLang] = useState<"hinglish" | "english">("hinglish");
  const [waDraft, setWaDraft] = useState("");
  const [waAiBusy, setWaAiBusy] = useState(false);

  // Team management form
  const [memberName, setMemberName] = useState("");
  const [memberRole, setMemberRole] = useState("Inside Sales");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const activeLeads = useMemo(
    () => state.leads.filter((l) => l.stage !== "Won" && l.stage !== "Lost"),
    [state.leads]
  );

  const pipelineValue = useMemo(
    () => activeLeads.reduce((s, l) => s + l.value, 0),
    [activeLeads]
  );
  const wonLeads = useMemo(() => state.leads.filter((l) => l.stage === "Won"), [state.leads]);
  const wonValue = useMemo(() => wonLeads.reduce((s, l) => s + l.value, 0), [wonLeads]);
  const monthlyTarget = state.monthlyTarget || 1000000;
  const targetPct = Math.min(100, Math.round((wonValue / Math.max(1, monthlyTarget)) * 100));
  const conversionRate =
    state.leads.length > 0 ? Math.round((wonLeads.length / state.leads.length) * 100) : 0;

  const todayFollowUps = useMemo(
    () => activeLeads.filter((l) => isToday(l.nextFollowUp)),
    [activeLeads]
  );
  const overdueFollowUps = useMemo(
    () => activeLeads.filter((l) => isOverdue(l.nextFollowUp, l.stage)),
    [activeLeads]
  );
  const stuckDeals = useMemo(
    () => activeLeads.filter((l) => daysSince(l.lastActivityAt) >= 4),
    [activeLeads]
  );
  const hotLeads = useMemo(
    () => activeLeads.filter((l) => computeLeadScore(l).tier === "Hot"),
    [activeLeads]
  );

  const digestLines = useMemo(
    () => generateOwnerDigest(state.leads, state.quotations, state.team, digestLang),
    [state.leads, state.quotations, state.team, digestLang]
  );

  const filteredLeads = useMemo(() => {
    return state.leads.filter((l) => {
      if (stageFilter !== "All" && l.stage !== stageFilter) return false;
      if (repFilter !== "All" && l.assignedTo !== repFilter) return false;
      if (quickFilter === "hot" && computeLeadScore(l).tier !== "Hot") return false;
      if (quickFilter === "overdue" && !isOverdue(l.nextFollowUp, l.stage)) return false;
      if (quickFilter === "today" && !isToday(l.nextFollowUp)) return false;
      if (quickFilter === "stuck" && (l.stage === "Won" || l.stage === "Lost" || daysSince(l.lastActivityAt) < 4))
        return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.email.toLowerCase().includes(q)
      );
    });
  }, [state.leads, search, stageFilter, repFilter, quickFilter]);

  const callingQueue = useMemo(() => {
    return [...activeLeads].sort((a, b) => {
      const ao = isOverdue(a.nextFollowUp, a.stage) ? 0 : isToday(a.nextFollowUp) ? 1 : 2;
      const bo = isOverdue(b.nextFollowUp, b.stage) ? 0 : isToday(b.nextFollowUp) ? 1 : 2;
      return ao - bo;
    });
  }, [activeLeads]);

  const currentCallLead = callingQueue[callIdx % Math.max(1, callingQueue.length)];
  const selectedLead = state.leads.find((l) => l.id === selectedLeadId) || null;
  const waLead = state.leads.find((l) => l.id === waLeadId) || state.leads[0];

  // Auto-sync editable WhatsApp draft when lead / tone / lang changes
  useEffect(() => {
    if (waLead) {
      setWaDraft(generateWhatsAppReply(waLead, waTone, waLang, state.brand.brandName));
    }
  }, [waLead?.id, waTone, waLang, state.brand.brandName]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAddLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addLead({
      name: newName.trim(),
      company: newCompany.trim(),
      phone: newPhone.trim(),
      email: newEmail.trim(),
      city: newCity.trim(),
      source: newSource,
      stage: newStage,
      value: Number(newValue) || 0,
      nextFollowUp: newFollowUp,
      notes: newNotes.trim(),
    });
    if (!res.added && res.duplicate) {
      showToast(`Duplicate blocked! Phone already belongs to ${res.duplicate.name}.`);
      return;
    }
    setAddOpen(false);
    setNewName("");
    setNewCompany("");
    setNewPhone("");
    setNewEmail("");
    setNewCity("");
    setNewNotes("");
    showToast(`Lead saved & assigned to ${res.lead?.assignedTo}!`);
  };

  const handleExportCsv = () => {
    const header = "Name,Company,Phone,City,Source,Stage,Value,AssignedTo,NextFollowUp";
    const rows = state.leads.map(
      (l) =>
        `"${l.name}","${l.company}","${l.phone}","${l.city}","${l.source}","${l.stage}",${l.value},"${l.assignedTo}","${l.nextFollowUp}"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.brand.brandName.toLowerCase()}-leads.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("CSV exported successfully!");
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      "Name,Company,Phone,City,Source,Stage,Value",
      "Amit Gupta,Gupta Traders,9810011223,Delhi,IndiaMART,New Lead,120000",
      "Kavita Rao,Rao Interiors,9820022334,Pune,Facebook Ads,New Lead,250000",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-leads-template.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Sample CSV template downloaded!");
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const lines = text.split(/\r?\n/).filter((ln) => ln.trim());
      const rows: Array<Partial<Lead>> = [];
      for (let i = 1; i < lines.length; i += 1) {
        const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        if (cols[0]) {
          rows.push({
            name: cols[0],
            company: cols[1] || "",
            phone: cols[2] || "",
            city: cols[3] || "",
            value: Number(cols[6]) || 0,
          });
        }
      }
      const res = importLeadsCsv(rows);
      showToast(`Imported ${res.added} leads (${res.skipped} duplicates skipped).`);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const simulateIndiaMartLead = () => {
    const names = [
      { name: "Pankaj Bansal", company: "Bansal Traders", city: "Ludhiana", phone: `98765${Math.floor(10000 + Math.random() * 89999)}`, value: 165000 },
      { name: "Shreya Kulkarni", company: "Kulkarni Exports", city: "Nashik", phone: `98220${Math.floor(10000 + Math.random() * 89999)}`, value: 310000 },
      { name: "Gaurav Arora", company: "Arora Builders", city: "Gurugram", phone: `98111${Math.floor(10000 + Math.random() * 89999)}`, value: 420000 },
    ];
    const pick = names[Math.floor(Math.random() * names.length)];
    const res = addLead({
      name: pick.name,
      company: pick.company,
      phone: pick.phone,
      email: "",
      city: pick.city,
      source: "IndiaMART",
      stage: "New Lead",
      value: pick.value,
      nextFollowUp: new Date().toISOString().slice(0, 16),
      notes: "Instant BuyLead auto-captured via simulated IndiaMART webhook.",
    });
    if (res.added && res.lead) {
      showToast(`⚡ IndiaMART lead captured & assigned to ${res.lead.assignedTo}!`);
    }
  };

  const simulateMetaAdLead = () => {
    const names = [
      { name: "Rohan Verma", company: "Verma Interiors", city: "Jaipur", phone: `98290${Math.floor(10000 + Math.random() * 89999)}`, value: 240000, campaign: "Jaipur Interior Lead Form" },
      { name: "Anjali Nair", company: "Nair Wellness Clinic", city: "Pune", phone: `98810${Math.floor(10000 + Math.random() * 89999)}`, value: 185000, campaign: "Clinic Growth Meta Ad" },
      { name: "Karan Mehta", company: "Mehta Real Estate", city: "Ahmedabad", phone: `98250${Math.floor(10000 + Math.random() * 89999)}`, value: 520000, campaign: "3BHK Luxury Lead Form" },
    ];
    const pick = names[Math.floor(Math.random() * names.length)];
    const metaLeadId = `ml_${Math.floor(100000000 + Math.random() * 899999999)}`;
    const res = addLead({
      name: pick.name,
      company: pick.company,
      phone: pick.phone,
      email: `${pick.name.split(" ")[0].toLowerCase()}@example.in`,
      city: pick.city,
      source: "Facebook Ads",
      stage: "New Lead",
      value: pick.value,
      nextFollowUp: new Date().toISOString().slice(0, 16),
      notes: `Captured from Meta Lead Ads — Campaign: ${pick.campaign} (Lead ID: ${metaLeadId})`,
      metaLeadId,
      metaCampaign: pick.campaign,
    });
    if (res.added && res.lead) {
      showToast(`Meta Ad Lead captured & assigned to ${res.lead.assignedTo}! Move to Demo/Won to train Meta AI.`);
    }
  };

  const sendWhatsApp = (lead: Lead, msg: string) => {
    const clean = lead.phone.replace(/\D/g, "");
    const phone = clean.length === 10 ? `91${clean}` : clean;
    addLeadActivity(lead.id, "whatsapp", `Sent WhatsApp: "${msg.slice(0, 65)}..."`);
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const advanceStage = (lead: Lead, e: React.MouseEvent) => {
    e.stopPropagation();
    const idx = LEAD_STAGES.indexOf(lead.stage);
    if (idx >= 0 && idx < LEAD_STAGES.indexOf("Won")) {
      const nextStage = LEAD_STAGES[idx + 1];
      updateLead(lead.id, { stage: nextStage }, `Advanced stage to ${nextStage}`, "stage");
      showToast(`${lead.name} moved to ${nextStage}`);
    }
  };

  const logOutcome = (lead: Lead, outcome: string, advance = false) => {
    addLeadActivity(lead.id, "call", `Call Outcome: ${outcome}`);
    if (advance && lead.stage === "New Lead") {
      updateLead(lead.id, { stage: "Contacted" }, "Auto-moved to Contacted", "stage");
    }
    showToast(`Logged: ${outcome}`);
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
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-950 px-4 py-3 text-xs font-semibold text-white shadow-2xl ring-1 ring-white/10">
          {toast}
        </div>
      )}

      {/* Top App Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
          dark ? "border-slate-800 bg-slate-950/90" : "border-slate-200 bg-white/90"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className={`rounded-lg p-1.5 transition ${
                dark ? "hover:bg-slate-800" : "hover:bg-slate-100"
              }`}
              title="Back to Website"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="brand-bg flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black text-white">
                {state.brand.brandName.slice(0, 1).toUpperCase()}
              </span>
              <div className="leading-none">
                <span className="block text-sm font-extrabold">{state.brand.brandName} CRM</span>
                <span className={`text-[10px] font-medium ${muted}`}>
                  Unlimited Users · AI Sales Workspace
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={state.industryPreset}
              onChange={(e) => {
                switchIndustryPreset(e.target.value as IndustryPreset);
                showToast("Industry sample workspace loaded!");
              }}
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-semibold lg:block ${
                dark
                  ? "border-slate-700 bg-slate-900 text-slate-200"
                  : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              <option value="msme">Works for Any Business (Universal)</option>
              <option value="real_estate">Template: Real Estate</option>
              <option value="agency">Template: Digital Agency</option>
              <option value="hospitality">Template: Hotel / Events</option>
            </select>

            <button
              onClick={() => setPasteOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                dark
                  ? "border-emerald-700/60 bg-emerald-950/50 text-emerald-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
              title="Paste WhatsApp or IndiaMART message"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Paste Lead</span>
            </button>

            <button
              onClick={() => setVoiceOpen(true)}
              className="brand-bg inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white shadow-sm"
            >
              <Mic className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Voice Lead</span>
            </button>

            <button
              onClick={() => setAddOpen(true)}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold ${
                dark
                  ? "border-slate-700 bg-slate-900 text-white hover:bg-slate-800"
                  : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add</span>
            </button>

            <button
              onClick={() => setDark((d) => !d)}
              className={`rounded-lg border p-2 ${
                dark
                  ? "border-slate-700 bg-slate-900 text-amber-400"
                  : "border-slate-200 bg-white text-slate-600"
              }`}
              title="Toggle Light / Dark Mode"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Navigation Sub-Bar */}
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {(
            [
              { id: "dashboard", label: "Owner Dashboard", icon: LayoutDashboard },
              { id: "pipeline", label: "Pipeline & Leads", icon: LayoutGrid },
              { id: "calling", label: "Power Calling", icon: PhoneCall },
              { id: "whatsapp", label: "WhatsApp AI", icon: MessageCircle },
              { id: "quotes", label: "Live Quotations", icon: FileText },
              { id: "team", label: `Team (${state.team.length})`, icon: Users },
              { id: "integrations", label: "Lead Capture", icon: Webhook },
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
          <Link
            href="/qr-app"
            className={`ml-auto shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              dark ? "text-indigo-300 hover:bg-slate-800" : "text-indigo-700 hover:bg-indigo-50"
            }`}
          >
            QR Check-In ↗
          </Link>
          <Link
            href="/attendance-app"
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              dark ? "text-emerald-300 hover:bg-slate-800" : "text-emerald-700 hover:bg-emerald-50"
            }`}
          >
            Attendance ↗
          </Link>
          <Link
            href="/hrm-app"
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              dark ? "text-amber-300 hover:bg-slate-800" : "text-amber-700 hover:bg-amber-50"
            }`}
          >
            HRM &amp; Tasks ↗
          </Link>
          <Link
            href="/restaurant-app"
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              dark ? "text-rose-300 hover:bg-slate-800" : "text-rose-700 hover:bg-rose-50"
            }`}
          >
            Restaurant ↗
          </Link>
          <Link
            href="/hotel-app"
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              dark ? "text-sky-300 hover:bg-slate-800" : "text-sky-700 hover:bg-sky-50"
            }`}
          >
            Hotel ↗
          </Link>
          <Link
            href="/admin"
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              dark ? "text-emerald-400 hover:bg-slate-800" : "text-emerald-700 hover:bg-emerald-50"
            }`}
          >
            Owner Admin →
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {/* Cloud Sync / Auth Status Strip */}
        <div
          className={`mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            auth.user && auth.cloudStatus === "connected"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : auth.cloudStatus === "setup_needed"
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-indigo-200 bg-indigo-50/70 text-indigo-900"
          }`}
        >
          {auth.user && auth.cloudStatus === "connected" ? (
            <>
              <span className="font-semibold">
                ● Cloud Synced ({auth.user.email}) — Leads, team & quotes save live in Supabase!
              </span>
              <button
                onClick={() => signOut()}
                className="rounded-lg bg-white px-3 py-1 font-bold text-slate-800 shadow-sm hover:bg-slate-50"
              >
                Sign Out
              </button>
            </>
          ) : auth.cloudStatus === "setup_needed" ? (
            <span className="font-semibold">
              ⚠ Supabase connected, run <code>supabase/schema.sql</code> once in SQL Editor to enable cloud sync.
            </span>
          ) : (
            <>
              <span className="font-semibold">
                ✨ Instant Demo Mode — Explore freely! Sign up free to save leads permanently to the cloud.
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="rounded-lg border border-indigo-300 bg-white px-3 py-1 font-bold text-indigo-800"
                >
                  Sign In
                </Link>
                <Link href="/signup" className="brand-bg rounded-lg px-3 py-1 font-bold text-white">
                  Create Free Account →
                </Link>
              </div>
            </>
          )}
        </div>

        {/* TAB 1: OWNER DASHBOARD */}
        {tab === "dashboard" && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Active Pipeline</p>
                <p className="mt-2 text-2xl font-extrabold">{formatINR(pipelineValue)}</p>
                <p className={`mt-1 text-xs ${muted}`}>{activeLeads.length} open deals</p>
              </div>
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Closed Won</p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-600">{formatINR(wonValue)}</p>
                <p className={`mt-1 text-xs ${muted}`}>{wonLeads.length} won deals</p>
              </div>
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Win Rate</p>
                <p className="mt-2 text-2xl font-extrabold text-indigo-600">{conversionRate}%</p>
                <p className={`mt-1 text-xs ${muted}`}>Total {state.leads.length} leads</p>
              </div>
              <div className={`rounded-2xl border p-5 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Due Today</p>
                <p className="mt-2 text-2xl font-extrabold">{todayFollowUps.length}</p>
                <p className={`mt-1 text-xs ${muted}`}>Ready in Calling Queue</p>
              </div>
              <div className={`col-span-2 rounded-2xl border p-5 lg:col-span-1 ${surface}`}>
                <p className={`text-xs font-semibold uppercase ${muted}`}>Overdue</p>
                <p className="mt-2 text-2xl font-extrabold text-rose-600">
                  {overdueFollowUps.length}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>{stuckDeals.length} stuck 4d+</p>
              </div>
            </div>

            {/* Monthly Revenue Target Meter */}
            <div className={`rounded-2xl border p-5 ${surface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-sm font-extrabold">Monthly Revenue Target</h2>
                </div>
                {editingTarget ? (
                  <div className="flex items-center gap-2 text-xs">
                    <input
                      type="number"
                      value={targetInput}
                      onChange={(e) => setTargetInput(e.target.value)}
                      className={`w-28 rounded-lg border px-2 py-1 font-bold ${inputCls}`}
                    />
                    <button
                      onClick={() => {
                        setMonthlyTarget(Number(targetInput) || 1000000);
                        setEditingTarget(false);
                        showToast("Monthly revenue target updated!");
                      }}
                      className="brand-bg rounded-lg px-2.5 py-1 font-bold text-white"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setTargetInput(String(monthlyTarget));
                      setEditingTarget(true);
                    }}
                    className="brand-text text-xs font-bold hover:underline"
                  >
                    {formatINR(wonValue)} / {formatINR(monthlyTarget)} ({targetPct}%) · Edit
                  </button>
                )}
              </div>
              <div className={`mt-3 h-3 w-full overflow-hidden rounded-full ${dark ? "bg-slate-800" : "bg-slate-100"}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${targetPct}%` }}
                />
              </div>
            </div>

            {/* AI 30-Sec Owner Digest */}
            <div className="rounded-2xl border border-indigo-500/30 bg-slate-950 p-6 text-white shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-emerald-400" />
                  <h2 className="text-lg font-extrabold">AI 30-Second Evening Owner Digest</h2>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-xs">
                    <button
                      onClick={() => setDigestLang("hinglish")}
                      className={`rounded-md px-3 py-1 font-semibold ${
                        digestLang === "hinglish" ? "bg-white text-slate-950" : "text-slate-300"
                      }`}
                    >
                      Hinglish
                    </button>
                    <button
                      onClick={() => setDigestLang("english")}
                      className={`rounded-md px-3 py-1 font-semibold ${
                        digestLang === "english" ? "bg-white text-slate-950" : "text-slate-300"
                      }`}
                    >
                      English
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      const text = `*${state.brand.brandName} Evening Digest*\n` + digestLines.map((l) => `• ${l}`).join("\n");
                      navigator.clipboard.writeText(text);
                      showToast("Digest copied for WhatsApp!");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy for WhatsApp
                  </button>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-slate-200">
                {digestLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Pipeline Stage Funnel + Team Accountability */}
              <div className="space-y-6 lg:col-span-2">
                <div className={`rounded-2xl border p-5 ${surface}`}>
                  <h3 className="text-base font-bold">Visual Sales Funnel by Stage</h3>
                  <div className="mt-4 space-y-3">
                    {LEAD_STAGES.filter((s) => s !== "Lost").map((st) => {
                      const items = state.leads.filter((l) => l.stage === st);
                      const sum = items.reduce((a, b) => a + b.value, 0);
                      const maxSum = Math.max(1, pipelineValue + wonValue);
                      const pct = Math.max(items.length > 0 ? 6 : 0, Math.round((sum / maxSum) * 100));
                      return (
                        <div key={st} className="text-xs">
                          <div className="mb-1 flex justify-between font-semibold">
                            <span>
                              {st} <span className={muted}>({items.length})</span>
                            </span>
                            <span>{formatINR(sum)}</span>
                          </div>
                          <div className={`h-2.5 w-full overflow-hidden rounded-full ${dark ? "bg-slate-800" : "bg-slate-100"}`}>
                            <div
                              className={`h-full rounded-full ${
                                st === "Won" ? "bg-emerald-500" : "brand-bg"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className={`rounded-2xl border p-5 ${surface}`}>
                  <h3 className="text-base font-bold">Team Follow-up Accountability</h3>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className={muted}>
                        <tr className="border-b border-slate-200/30">
                          <th className="pb-2.5 font-semibold">Salesperson</th>
                          <th className="pb-2.5 font-semibold">Open Deals</th>
                          <th className="pb-2.5 font-semibold">Pipeline ₹</th>
                          <th className="pb-2.5 font-semibold">Overdue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/20">
                        {state.team.map((m) => {
                          const mine = activeLeads.filter((l) => l.assignedTo === m.name);
                          const myOverdue = mine.filter((l) => isOverdue(l.nextFollowUp, l.stage)).length;
                          const myVal = mine.reduce((s, l) => s + l.value, 0);
                          return (
                            <tr key={m.id}>
                              <td className="py-3 font-semibold">
                                {m.name}
                                <span className={`block text-[10px] font-normal ${muted}`}>{m.role}</span>
                              </td>
                              <td className="py-3">{mine.length}</td>
                              <td className="py-3 font-semibold">{formatINR(myVal)}</td>
                              <td className="py-3">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                    myOverdue > 0
                                      ? "bg-rose-50 text-rose-700"
                                      : "bg-emerald-50 text-emerald-700"
                                  }`}
                                >
                                  {myOverdue > 0 ? `${myOverdue} missed` : "On track"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Quote View Alerts + Hot Deals + Stuck Deals */}
              <div className="space-y-4">
                <div className={`rounded-2xl border p-5 ${surface}`}>
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <Eye className="h-4 w-4 text-amber-500" /> Live Quotation Alerts
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {state.quotations.slice(0, 3).map((q) => (
                      <div
                        key={q.id}
                        className={`rounded-xl border p-3 text-xs ${
                          dark ? "border-slate-800 bg-slate-950" : "border-slate-100 bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span>{q.customerName}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] ${
                              q.status === "Approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : q.views > 0
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {q.status === "Approved" ? "Approved ✓" : `${q.views} views`}
                          </span>
                        </div>
                        <p className={`mt-1 ${muted}`} suppressHydrationWarning>
                          #{q.quoteNumber} ·{" "}
                          {q.lastViewedAt ? `Seen ${formatDateTime(q.lastViewedAt)}` : "Not opened yet"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`rounded-2xl border p-5 ${surface}`}>
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <AlertTriangle className="h-4 w-4 text-rose-500" /> Stuck Deals ({stuckDeals.length})
                  </h3>
                  <div className="mt-3 space-y-2">
                    {stuckDeals.length > 0 ? (
                      stuckDeals.slice(0, 3).map((l) => (
                        <button
                          key={l.id}
                          onClick={() => {
                            setSelectedLeadId(l.id);
                            setTab("pipeline");
                          }}
                          className={`flex w-full items-center justify-between rounded-xl border border-rose-200/70 p-2.5 text-left text-xs ${
                            dark ? "bg-rose-950/20" : "bg-rose-50/60"
                          }`}
                        >
                          <div>
                            <p className="font-bold">{l.name}</p>
                            <p className={muted} suppressHydrationWarning>Idle {daysSince(l.lastActivityAt)}d · {l.assignedTo}</p>
                          </div>
                          <span className="font-extrabold text-rose-600">{formatINR(l.value)}</span>
                        </button>
                      ))
                    ) : (
                      <p className={`text-xs ${muted}`}>No idle deals right now 🎉</p>
                    )}
                  </div>
                </div>

                <div className={`rounded-2xl border p-5 ${surface}`}>
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <Flame className="h-4 w-4 text-orange-500" /> Top Hot Deals ({hotLeads.length})
                  </h3>
                  <div className="mt-3 space-y-2">
                    {hotLeads.slice(0, 3).map((l) => (
                      <button
                        key={l.id}
                        onClick={() => {
                          setSelectedLeadId(l.id);
                          setTab("pipeline");
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border p-2.5 text-left text-xs transition hover:border-indigo-400 ${
                          dark ? "border-slate-800 bg-slate-950" : "border-slate-100 bg-slate-50"
                        }`}
                      >
                        <div>
                          <p className="font-bold">{l.name}</p>
                          <p className={muted}>{l.stage} · {l.assignedTo}</p>
                        </div>
                        <span className="font-extrabold text-emerald-600">{formatINR(l.value)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PIPELINE & LEADS */}
        {tab === "pipeline" && (
          <div className="space-y-4">
            {/* Quick Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `All (${state.leads.length})` },
                  { id: "hot", label: `🔥 Hot (${hotLeads.length})` },
                  { id: "overdue", label: `⚠ Overdue (${overdueFollowUps.length})` },
                  { id: "today", label: `📅 Due Today (${todayFollowUps.length})` },
                  { id: "stuck", label: `🚨 Stuck 4d+ (${stuckDeals.length})` },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => setQuickFilter(chip.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    quickFilter === chip.id
                      ? "brand-bg text-white shadow-sm"
                      : dark
                      ? "border border-slate-700 bg-slate-900 text-slate-300"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, city, phone..."
                    className={`rounded-xl border py-2 pl-9 pr-3 text-xs outline-none ${inputCls}`}
                  />
                </div>
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${inputCls}`}
                >
                  <option value="All">All Stages</option>
                  {LEAD_STAGES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <select
                  value={repFilter}
                  onChange={(e) => setRepFilter(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${inputCls}`}
                >
                  <option value="All">All Reps</option>
                  {state.team.map((m) => (
                    <option key={m.id} value={m.name}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleDownloadSampleCsv}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                    dark ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"
                  }`}
                >
                  Sample CSV
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    dark ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" /> Import
                </button>
                <input ref={fileInputRef} type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
                <button
                  onClick={handleExportCsv}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    dark ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"
                  }`}
                >
                  <Download className="h-3.5 w-3.5" /> Export
                </button>
                <div className={`inline-flex rounded-lg border p-0.5 ${dark ? "border-slate-700" : "border-slate-200 bg-white"}`}>
                  <button
                    onClick={() => setPipelineView("kanban")}
                    className={`rounded-md p-1.5 ${pipelineView === "kanban" ? "brand-bg text-white" : ""}`}
                    title="Kanban View"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setPipelineView("list")}
                    className={`rounded-md p-1.5 ${pipelineView === "list" ? "brand-bg text-white" : ""}`}
                    title="List View"
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {pipelineView === "kanban" ? (
              <div className="flex gap-4 overflow-x-auto pb-4">
                {LEAD_STAGES.filter((s) => stageFilter === "All" || s === stageFilter).map((stage) => {
                  const items = filteredLeads.filter((l) => l.stage === stage);
                  const sum = items.reduce((a, b) => a + b.value, 0);
                  const isOver = dragOverStage === stage;
                  return (
                    <div
                      key={stage}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverStage(stage);
                      }}
                      onDragLeave={() => setDragOverStage(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverStage(null);
                        if (dragLeadId) {
                          const target = state.leads.find((x) => x.id === dragLeadId);
                          if (target && target.stage !== stage) {
                            updateLead(target.id, { stage }, `Dragged to ${stage}`, "stage");
                            showToast(`${target.name} moved to ${stage}`);
                          }
                          setDragLeadId(null);
                        }
                      }}
                      className={`w-72 shrink-0 rounded-2xl border p-3 transition ${
                        isOver
                          ? "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-300"
                          : dark
                          ? "border-slate-800 bg-slate-900/60"
                          : "border-slate-200 bg-slate-100/70"
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between px-1">
                        <div>
                          <p className="text-xs font-extrabold">{stage}</p>
                          <p className={`text-[10px] ${muted}`}>{formatINR(sum)}</p>
                        </div>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm">
                          {items.length}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {items.map((lead) => {
                          const score = computeLeadScore(lead);
                          const overdue = isOverdue(lead.nextFollowUp, lead.stage);
                          const canAdvance = LEAD_STAGES.indexOf(lead.stage) < LEAD_STAGES.indexOf("Won");
                          return (
                            <div
                              key={lead.id}
                              draggable
                              onDragStart={() => setDragLeadId(lead.id)}
                              onDragEnd={() => {
                                setDragLeadId(null);
                                setDragOverStage(null);
                              }}
                              onClick={() => setSelectedLeadId(lead.id)}
                              className={`cursor-pointer rounded-xl border p-3.5 transition hover:border-indigo-400 hover:shadow-md ${surface}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold">{lead.name}</p>
                                  <p className={`text-[11px] ${muted}`}>
                                    {lead.company || lead.city || lead.source}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                    score.tier === "Hot"
                                      ? "bg-orange-50 text-orange-700"
                                      : score.tier === "Warm"
                                      ? "bg-amber-50 text-amber-700"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {score.tier === "Hot" ? "🔥" : ""} {score.score}
                                </span>
                              </div>
                              <div className="mt-3 flex items-center justify-between text-xs">
                                <span className="font-extrabold text-emerald-600">
                                  {formatINR(lead.value)}
                                </span>
                                <span
                                  suppressHydrationWarning
                                  className={`text-[10px] font-semibold ${
                                    overdue ? "text-rose-600" : muted
                                  }`}
                                >
                                  {overdue ? "⚠ Overdue" : formatShortDate(lead.nextFollowUp)}
                                </span>
                              </div>
                              <div className={`mt-2 flex items-center justify-between border-t border-slate-200/20 pt-2 text-[10px] ${muted}`}>
                                <span>{lead.assignedTo}</span>
                                {canAdvance ? (
                                  <button
                                    onClick={(e) => advanceStage(lead, e)}
                                    className="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700 hover:bg-indigo-100"
                                    title="Move to next stage"
                                  >
                                    Next <ArrowRight className="h-2.5 w-2.5" />
                                  </button>
                                ) : (
                                  <span>{lead.source}</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={`overflow-x-auto rounded-2xl border ${surface}`}>
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className={`border-b border-slate-200/30 uppercase tracking-wider ${muted}`}>
                    <tr>
                      <th className="px-4 py-3">Lead</th>
                      <th className="px-4 py-3">Stage</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-4 py-3">Value</th>
                      <th className="px-4 py-3">Assigned</th>
                      <th className="px-4 py-3">Next Follow-up</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/20">
                    {filteredLeads.map((l) => {
                      const score = computeLeadScore(l);
                      return (
                        <tr key={l.id} className={dark ? "hover:bg-slate-800/40" : "hover:bg-slate-50"}>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => setSelectedLeadId(l.id)}
                              className="text-left font-bold hover:text-indigo-600"
                            >
                              {l.name}
                            </button>
                            <p className={`text-[10px] ${muted}`}>{l.phone} · {l.city}</p>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={l.stage}
                              onChange={(e) =>
                                updateLead(
                                  l.id,
                                  { stage: e.target.value as LeadStage },
                                  `Stage moved to ${e.target.value}`,
                                  "stage"
                                )
                              }
                              className={`rounded-lg border px-2 py-1 text-xs ${inputCls}`}
                            >
                              {LEAD_STAGES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 font-bold">{score.tier} ({score.score})</td>
                          <td className="px-4 py-3 font-bold text-emerald-600">{formatINR(l.value)}</td>
                          <td className="px-4 py-3">{l.assignedTo}</td>
                          <td className="px-4 py-3" suppressHydrationWarning>{formatDateTime(l.nextFollowUp)}</td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => setSelectedLeadId(l.id)}
                              className="brand-text font-semibold hover:underline"
                            >
                              Open
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className={`text-[11px] ${muted}`}>
              Tip: Drag & drop any card across stages on desktop, or tap <strong>Next →</strong> on mobile.
            </p>
          </div>
        )}

        {/* TAB 3: POWER CALLING QUEUE */}
        {tab === "calling" && (
          <div className="mx-auto max-w-lg space-y-4 py-4">
            <div className="text-center">
              <p className="brand-text text-xs font-bold uppercase tracking-widest">
                Mobile 1-Thumb Field Sales Mode
              </p>
              <h2 className="mt-1 text-2xl font-extrabold">Power Calling Queue</h2>
              <p className={`text-xs ${muted}`}>
                {callingQueue.length} prioritized leads (overdue & today first)
              </p>
            </div>

            {currentCallLead ? (
              <div className={`rounded-3xl border p-6 shadow-xl ${surface}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      {currentCallLead.stage} · {currentCallLead.source}
                    </span>
                    <h3 className="mt-2 text-2xl font-extrabold">{currentCallLead.name}</h3>
                    <p className={`text-sm ${muted}`}>
                      {currentCallLead.company || currentCallLead.city} · {currentCallLead.phone}
                    </p>
                  </div>
                  <p className="text-lg font-extrabold text-emerald-600">
                    {formatINR(currentCallLead.value)}
                  </p>
                </div>

                {isOverdue(currentCallLead.nextFollowUp, currentCallLead.stage) && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700" suppressHydrationWarning>
                    <AlertTriangle className="h-4 w-4" /> Overdue follow-up from{" "}
                    {formatDateTime(currentCallLead.nextFollowUp)}
                  </div>
                )}

                <div
                  className={`mt-4 rounded-xl border p-3.5 text-sm ${
                    dark ? "border-slate-800 bg-slate-950" : "border-slate-100 bg-slate-50"
                  }`}
                >
                  {currentCallLead.notes || "No notes yet."}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <a
                    href={`tel:${currentCallLead.phone}`}
                    onClick={() =>
                      addLeadActivity(currentCallLead.id, "call", "Placed call via Power Queue")
                    }
                    className="brand-bg flex items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold text-white shadow-lg"
                  >
                    <Phone className="h-5 w-5" /> Call Now
                  </a>
                  <button
                    onClick={() =>
                      sendWhatsApp(
                        currentCallLead,
                        generateWhatsAppReply(currentCallLead, "polite", "hinglish", state.brand.brandName)
                      )
                    }
                    className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 text-sm font-bold text-white shadow-lg"
                  >
                    <MessageCircle className="h-5 w-5" /> WhatsApp
                  </button>
                </div>

                {/* 1-Tap Call Outcomes */}
                <div className="mt-4">
                  <p className={`mb-1.5 text-[10px] font-bold uppercase ${muted}`}>Log Call Outcome</p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {[
                      { label: "Connected ✓", adv: true },
                      { label: "Busy / Callback", adv: false },
                      { label: "Switched Off", adv: false },
                      { label: "Interested 🔥", adv: true },
                    ].map((o) => (
                      <button
                        key={o.label}
                        onClick={() => logOutcome(currentCallLead, o.label, o.adv)}
                        className={`rounded-lg border px-2 py-2 text-[10px] font-bold transition ${
                          dark
                            ? "border-slate-700 bg-slate-950 hover:bg-slate-800"
                            : "border-slate-200 bg-slate-50 hover:bg-indigo-50"
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Reschedule Chips */}
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { label: "+2 hrs", iso: () => makeOffsetIso(2) },
                    { label: "Tomorrow 11 AM", iso: () => makeOffsetIso(24, 11) },
                    { label: "+3 Days", iso: () => makeOffsetIso(72, 11) },
                  ].map((r) => (
                    <button
                      key={r.label}
                      onClick={() => {
                        updateLead(
                          currentCallLead.id,
                          { nextFollowUp: r.iso() },
                          `Rescheduled follow-up: ${r.label}`,
                          "call"
                        );
                        setCallIdx((i) => i + 1);
                        showToast(`Scheduled (${r.label}) → Next lead!`);
                      }}
                      className="rounded-xl border border-slate-200 py-2.5 text-[11px] font-bold hover:bg-slate-50 dark:border-slate-700"
                    >
                      {r.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      updateLead(currentCallLead.id, { stage: "Won" }, "🎉 Closed Won from Power Calling!", "stage");
                      showToast(`🎉 ${currentCallLead.name} marked WON!`);
                    }}
                    className="rounded-xl bg-emerald-600/10 py-3 text-xs font-bold text-emerald-700 hover:bg-emerald-600/20"
                  >
                    Mark Won 🎉
                  </button>
                  <button
                    onClick={() => setCallIdx((i) => i + 1)}
                    className="rounded-xl bg-slate-900 py-3 text-xs font-bold text-white"
                  >
                    Next ({(callIdx % callingQueue.length) + 1}/{callingQueue.length}) →
                  </button>
                </div>
              </div>
            ) : (
              <div className={`rounded-2xl border p-10 text-center ${surface}`}>
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                <p className="mt-2 font-bold">All caught up! Zero pending calls.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: WHATSAPP AI HUB */}
        {tab === "whatsapp" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`rounded-2xl border p-6 lg:col-span-7 ${surface}`}>
              <h2 className="text-lg font-extrabold">AI Hinglish & English WhatsApp Writer</h2>
              <p className={`mt-1 text-xs ${muted}`}>
                Works on Day 1 without Meta API approval. Edit your message freely before clicking Send.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={waLead?.id || ""}
                  onChange={(e) => setWaLeadId(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${inputCls}`}
                >
                  {state.leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({formatINR(l.value)})
                    </option>
                  ))}
                </select>
                <select
                  value={waTone}
                  onChange={(e) => setWaTone(e.target.value as "polite" | "value" | "urgent")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${inputCls}`}
                >
                  <option value="polite">Tone: Polite Check-in</option>
                  <option value="value">Tone: Value / Quote Push</option>
                  <option value="urgent">Tone: Urgent Close</option>
                </select>
                <select
                  value={waLang}
                  onChange={(e) => setWaLang(e.target.value as "hinglish" | "english")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${inputCls}`}
                >
                  <option value="hinglish">Hinglish (Best in India)</option>
                  <option value="english">Professional English</option>
                </select>
              </div>

              {/* 5 Quick MSME Templates */}
              {waLead && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {WHATSAPP_QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() =>
                        setWaDraft(fillWhatsAppTemplate(tpl, waLead, waLang, state.brand.brandName))
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        dark
                          ? "border-slate-700 bg-slate-950 hover:border-emerald-500"
                          : "border-slate-200 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50"
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              )}

              <textarea
                rows={4}
                value={waDraft}
                onChange={(e) => setWaDraft(e.target.value)}
                className="mt-4 w-full rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm leading-relaxed text-slate-900 outline-none focus:border-emerald-500"
              />

              {waLead && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => sendWhatsApp(waLead, waDraft)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" /> Send on WhatsApp & Log
                  </button>
                  <button
                    type="button"
                    disabled={waAiBusy}
                    onClick={async () => {
                      setWaAiBusy(true);
                      try {
                        const res = await fetch("/api/ai/whatsapp-reply", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            leadName: waLead.name,
                            company: waLead.company,
                            city: waLead.city,
                            stage: waLead.stage,
                            value: waLead.value,
                            notes: waLead.notes,
                            tone: waTone,
                            lang: waLang,
                            brandName: state.brand.brandName,
                          }),
                        });
                        const data = (await res.json()) as { ok?: boolean; message?: string };
                        if (data.ok && data.message) {
                          setWaDraft(data.message);
                          showToast("✨ Fresh reply generated by Gemini AI!");
                        } else {
                          setWaDraft(
                            generateWhatsAppReply(waLead, waTone, waLang, state.brand.brandName)
                          );
                          showToast("Smart local draft refreshed (add GEMINI_API_KEY for live Gemini AI).");
                        }
                      } catch {
                        showToast("Could not reach AI writer — keeping current draft.");
                      } finally {
                        setWaAiBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {waAiBusy ? "Writing..." : "Smart Rewrite (Gemini AI)"}
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(waDraft);
                      showToast("Message copied!");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Text
                  </button>
                </div>
              )}
            </div>

            <div className={`rounded-2xl border p-6 lg:col-span-5 ${surface}`}>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">
                Stage 3 · Cloud API Ready
              </span>
              <h3 className="mt-3 text-lg font-extrabold">Automated Drip Sequence</h3>
              <p className={`mt-1 text-xs ${muted}`}>
                Toggle rules that fire automatically once your Meta WhatsApp Cloud API token is connected.
              </p>

              <div className="mt-5 space-y-3">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/50 p-4">
                  <div>
                    <p className="text-sm font-bold">5-Second Auto Welcome</p>
                    <p className={`text-xs ${muted}`}>Fires on new IndiaMART / FB / Form leads</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.whatsappAutoWelcome}
                    onChange={(e) =>
                      setWhatsappSettings({ whatsappAutoWelcome: e.target.checked })
                    }
                    className="h-4 w-4 accent-emerald-600"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/50 p-4">
                  <div>
                    <p className="text-sm font-bold">Day 1 / Day 3 / Day 7 Drip</p>
                    <p className={`text-xs ${muted}`}>Auto-nudge unclosed leads politely</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.whatsappDripEnabled}
                    onChange={(e) =>
                      setWhatsappSettings({ whatsappDripEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-emerald-600"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: LIVE TRACKABLE QUOTATIONS */}
        {tab === "quotes" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold">Smart Trackable Quotations</h2>
                <p className={`text-xs ${muted}`}>
                  Share any quote link on WhatsApp — view count & buyer approvals update live inside CRM!
                </p>
              </div>
              <button
                onClick={() => setQuoteOpen(true)}
                className="brand-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" /> Create Quotation
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {state.quotations.map((q) => {
                const sub = q.items.reduce((s, i) => s + i.qty * i.rate, 0);
                const grand = Math.round(sub * (1 + q.gstPercent / 100));
                return (
                  <div key={q.id} className={`rounded-2xl border p-5 ${surface}`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-bold text-indigo-600">#{q.quoteNumber}</p>
                        <h3 className="mt-0.5 text-base font-bold">{q.customerName}</h3>
                        <p className={`text-xs ${muted}`}>{q.customerCompany}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          q.status === "Approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : q.views > 0
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {q.status === "Approved" ? "Approved ✓" : `${q.views} views`}
                      </span>
                    </div>

                    <div className="mt-4 border-y border-slate-200/30 py-3">
                      <p className="text-2xl font-extrabold">{formatINR(grand)}</p>
                      <p className={`text-[11px] ${muted}`} suppressHydrationWarning>
                        Incl. {q.gstPercent}% GST ·{" "}
                        {q.lastViewedAt ? `Opened ${formatDateTime(q.lastViewedAt)}` : "Not opened yet"}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/quote/${q.id}`}
                        target="_blank"
                        className="brand-bg inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open
                      </Link>
                      <button
                        onClick={() => {
                          const url = `${window.location.origin}/quote/${q.id}`;
                          const msg = `Namaste ${q.customerName} ji! ${state.brand.brandName} ki taraf se aapka GST Quotation #${q.quoteNumber} (${formatINR(grand)}) ready hai. Yahan click karke dekhein & approve karein:\n${url}`;
                          const clean = q.customerPhone.replace(/\D/g, "");
                          const phone = clean.length === 10 ? `91${clean}` : clean;
                          if (q.leadId) {
                            addLeadActivity(q.leadId, "quote", `Shared live quote #${q.quoteNumber} on WhatsApp`);
                          }
                          window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Share
                      </button>
                      <button
                        onClick={() => {
                          const url = `${window.location.origin}/quote/${q.id}`;
                          navigator.clipboard.writeText(url);
                          showToast("Live quotation link copied!");
                        }}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 6: UNLIMITED TEAM MANAGER */}
        {tab === "team" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!memberName.trim()) return;
                addTeamMember(memberName, memberRole);
                setMemberName("");
                showToast("Salesperson added — unlimited seats included!");
              }}
              className={`space-y-3 rounded-2xl border p-6 lg:col-span-4 ${surface}`}
            >
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                ∞ Unlimited Users Included
              </span>
              <h2 className="text-lg font-extrabold">Add Team Member</h2>
              <p className={`text-xs ${muted}`}>
                Add callers, managers, or field reps — zero per-user charge!
              </p>
              <input
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Full Name (e.g. Neha Singh)"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm ${inputCls}`}
              />
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm ${inputCls}`}
              >
                <option>Inside Sales</option>
                <option>Field Sales</option>
                <option>Senior Sales</option>
                <option>Sales Manager</option>
                <option>Owner</option>
              </select>
              <button type="submit" className="brand-bg w-full rounded-xl py-3 text-sm font-semibold text-white">
                + Add to Sales Team
              </button>
            </form>

            <div className={`rounded-2xl border p-6 lg:col-span-8 ${surface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold">Active Sales Team ({state.team.length})</h2>
                <span className={`text-xs font-semibold ${state.roundRobinEnabled ? "text-emerald-600" : muted}`}>
                  Round-Robin: {state.roundRobinEnabled ? "ON" : "OFF"}
                </span>
              </div>
              <div className="mt-4 divide-y divide-slate-200/30">
                {state.team.map((m) => {
                  const mine = activeLeads.filter((l) => l.assignedTo === m.name);
                  const myWon = wonLeads
                    .filter((l) => l.assignedTo === m.name)
                    .reduce((s, l) => s + l.value, 0);
                  const myOverdue = mine.filter((l) => isOverdue(l.nextFollowUp, l.stage)).length;
                  return (
                    <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs">
                      <div>
                        <p className="text-sm font-bold">{m.name}</p>
                        <p className={muted}>{m.role}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span>{mine.length} open</span>
                        <span className="font-bold text-emerald-600">{formatINR(myWon)} won</span>
                        <span className={myOverdue > 0 ? "font-bold text-rose-600" : muted}>
                          {myOverdue} overdue
                        </span>
                        {state.team.length > 1 && (
                          <button
                            onClick={() => {
                              removeTeamMember(m.id);
                              showToast(`Removed ${m.name}`);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Remove member"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: LEAD CAPTURE & 2-WAY META ADS / CAPI */}
        {tab === "integrations" && (
          <div className="space-y-6">
            {/* 2-Way Meta Ads & Conversions API (CAPI for CRM) */}
            <div className={`rounded-3xl border-2 border-indigo-200 p-6 shadow-sm ${surface}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
                    2-Way Closed-Loop AI · Better Lead Quality
                  </span>
                  <h2 className="mt-1.5 text-xl font-extrabold">
                    Meta Ads Lead Sync + Conversions API (CAPI)
                  </h2>
                  <p className={`mt-1 text-xs ${muted}`}>
                    Meta Lead Ads seedha CRM mein aayengi — aur jab aapka staff stage update karega (Demo, Quote, Won), CRM Meta ko SHA-256 signal bhejega taaki Meta sirf quality buyers target kare!
                  </p>
                </div>
                <button
                  onClick={simulateMetaAdLead}
                  className="brand-bg inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow-lg"
                >
                  <Sparkles className="h-4 w-4" /> Simulate Incoming Meta Ad Lead
                </button>
              </div>

              {/* 3-Step Visual Loop */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 text-xs md:grid-cols-3">
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-indigo-950">
                  <p className="font-extrabold">1. Meta Ad → CRM (Instant)</p>
                  <p className="mt-0.5 text-[11px] text-indigo-800">Facebook/Instagram lead form 1 second mein CRM mein auto-assign hoti hai.</p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3.5 text-amber-950">
                  <p className="font-extrabold">2. Staff Updates Stage</p>
                  <p className="mt-0.5 text-[11px] text-amber-800">Team lead ko Contacted, Demo (Qualified), Quote, ya Won mark karti hai.</p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-emerald-950">
                  <p className="font-extrabold">3. CRM → Meta CAPI Signal</p>
                  <p className="mt-0.5 text-[11px] text-emerald-800">Meta algorithm samajhta hai kaun asli buyer hai → CPL kam, quality high!</p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Inbound Webhook + Credentials */}
                <div className="space-y-3 text-xs">
                  <div>
                    <label className={`mb-1 block font-bold ${muted}`}>
                      Meta Lead Ads Webhook URL (Paste in Meta App / Zapier / Pabbly)
                    </label>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-950 px-3 py-2 font-mono text-[11px] text-emerald-400">
                      <span className="flex-1 truncate">
                        /api/webhooks/meta-leads{auth.workspaceId ? `?w=${auth.workspaceId}` : ""}
                      </span>
                      <button
                        onClick={() => {
                          const full = `${window.location.origin}/api/webhooks/meta-leads${
                            auth.workspaceId ? `?w=${auth.workspaceId}` : ""
                          }`;
                          navigator.clipboard.writeText(full);
                          showToast("Meta Webhook URL copied!");
                        }}
                        className="rounded bg-white/10 px-2 py-1 font-sans text-[10px] font-bold text-white"
                      >
                        Copy
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className={`mb-1 block font-bold ${muted}`}>Meta Dataset / Pixel ID</label>
                      <input
                        value={state.metaAds?.pixelId || ""}
                        onChange={(e) => updateMetaAdsConfig({ pixelId: e.target.value })}
                        placeholder="e.g. 123456789012345"
                        className={`w-full rounded-xl border px-3 py-2 font-mono ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 block font-bold ${muted}`}>Test Event Code (Optional)</label>
                      <input
                        value={state.metaAds?.testEventCode || ""}
                        onChange={(e) => updateMetaAdsConfig({ testEventCode: e.target.value })}
                        placeholder="e.g. TEST48219"
                        className={`w-full rounded-xl border px-3 py-2 font-mono ${inputCls}`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={`mb-1 block font-bold ${muted}`}>Conversions API Access Token</label>
                      <input
                        type="password"
                        value={state.metaAds?.accessToken || ""}
                        onChange={(e) => updateMetaAdsConfig({ accessToken: e.target.value })}
                        placeholder="EAA... (Stored safely in your browser/workspace)"
                        className={`w-full rounded-xl border px-3 py-2 font-mono ${inputCls}`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={`mb-1 block font-bold ${muted}`}>Webhook Verify Token</label>
                      <input
                        value={state.metaAds?.verifyToken || "scaleflow_meta_verify_2026"}
                        onChange={(e) => updateMetaAdsConfig({ verifyToken: e.target.value })}
                        className={`w-full rounded-xl border px-3 py-2 font-mono ${inputCls}`}
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 text-slate-900">
                    <div>
                      <p className="font-bold">Auto-Send CAPI Signal on Stage Change</p>
                      <p className="text-[11px] text-slate-600">
                        {state.metaAds?.pixelId && state.metaAds?.accessToken
                          ? "● LIVE mode — sends directly to Meta Graph API v21.0"
                          : "● Sandbox mode — logs SHA-256 preview (add Pixel ID + Token to go live)"}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={state.metaAds?.autoSyncOnStageChange ?? true}
                      onChange={(e) => updateMetaAdsConfig({ autoSyncOnStageChange: e.target.checked })}
                      className="h-4 w-4 accent-indigo-600"
                    />
                  </label>
                </div>

                {/* Stage Event Mapping + Live Log */}
                <div className="space-y-4 text-xs">
                  <div>
                    <p className="mb-2 font-extrabold">CRM Stage → Meta Conversion Event Mapping</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(["Contacted", "Demo", "Quotation Sent", "Negotiation", "Won"] as LeadStage[]).map(
                        (st) => (
                          <div
                            key={st}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 px-3 py-2"
                          >
                            <span className="font-bold">{st}</span>
                            <select
                              value={state.metaAds?.stageEventMap?.[st] || ""}
                              onChange={(e) =>
                                updateMetaAdsConfig({
                                  stageEventMap: { [st]: e.target.value },
                                })
                              }
                              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${inputCls}`}
                            >
                              <option value="">Off</option>
                              <option value="Contact">Contact</option>
                              <option value="QualifiedLead">QualifiedLead</option>
                              <option value="InitiateCheckout">InitiateCheckout</option>
                              <option value="AddToCart">AddToCart</option>
                              <option value="Purchase">Purchase</option>
                              <option value="Lead">Lead</option>
                            </select>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="font-extrabold">
                        Live Meta CAPI Signal Log ({(state.metaLogs || []).length})
                      </p>
                      {(state.metaLogs || []).length > 0 && (
                        <button
                          onClick={clearMetaLogs}
                          className="text-[11px] font-semibold text-rose-600 hover:underline"
                        >
                          Clear Log
                        </button>
                      )}
                    </div>
                    <div className="max-h-52 space-y-2 overflow-y-auto">
                      {(state.metaLogs || []).length === 0 ? (
                        <p className={`rounded-xl border border-dashed border-slate-200 p-4 text-center text-[11px] ${muted}`}>
                          Move any lead to <strong>Demo</strong> or <strong>Won</strong> in Pipeline to see the SHA-256 Meta CAPI signal appear here instantly!
                        </p>
                      ) : (
                        (state.metaLogs || []).map((lg) => (
                          <div
                            key={lg.id}
                            className={`rounded-xl border p-2.5 text-[11px] ${
                              lg.status === "error"
                                ? "border-rose-200 bg-rose-50 text-rose-900"
                                : "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-bold">
                              <span>
                                {lg.leadName} → {lg.stage} ({lg.eventName})
                              </span>
                              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] uppercase shadow-sm">
                                {lg.mode}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] opacity-80">
                              ₹{lg.value.toLocaleString("en-IN")} · {lg.hashedPhonePreview}
                            </p>
                            <p className="mt-0.5 text-[10px] opacity-70" suppressHydrationWarning>
                              {lg.message} · {formatDateTime(lg.at)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className={`rounded-2xl border p-6 ${surface}`}>
                <h2 className="text-lg font-extrabold">Zero-Code Lead Capture Form</h2>
                <p className={`mt-1 text-xs ${muted}`}>
                  Put this link on your website, Instagram bio, or ads. Every submission lands in CRM with duplicate blocking &amp; auto-assignment.
                </p>
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800">
                  <span className="flex-1 truncate">
                    {auth.workspaceId ? `/lead-form?w=${auth.workspaceId}` : "/lead-form"}
                  </span>
                  <Link
                    href={auth.workspaceId ? `/lead-form?w=${auth.workspaceId}` : "/lead-form"}
                    target="_blank"
                    className="brand-bg rounded-lg px-3 py-1.5 font-sans font-semibold text-white"
                  >
                    Open Form ↗
                  </Link>
                </div>

                <label className="mt-5 flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/50 p-4">
                  <div>
                    <p className="text-sm font-bold">Round-Robin Auto Assign</p>
                    <p className={`text-xs ${muted}`}>
                      Distributes incoming leads evenly across {state.team.length} reps
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.roundRobinEnabled}
                    onChange={(e) => setRoundRobinEnabled(e.target.checked)}
                    className="h-4 w-4 accent-indigo-600"
                  />
                </label>
              </div>

              <div className={`rounded-2xl border p-6 ${surface}`}>
                <h2 className="text-lg font-extrabold">IndiaMART BuyLead Webhook</h2>
                <p className={`mt-1 text-xs ${muted}`}>
                  Test instant lead capture right now by simulating an incoming IndiaMART enquiry.
                </p>
                <div className="mt-4 rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-emerald-400">
                  POST /api/webhooks/leads?source=indiamart
                </div>
                <button
                  onClick={simulateIndiaMartLead}
                  className="brand-bg mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg"
                >
                  <Sparkles className="h-4 w-4" /> Simulate Incoming IndiaMART Lead
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* LEAD DETAIL DRAWER (Inline Editing + Quick Chips + Outcomes) */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className={`flex h-full w-full max-w-md flex-col border-l p-6 shadow-2xl ${surface}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-indigo-600">
                  {selectedLead.source} · {computeLeadScore(selectedLead).tier} (
                  {computeLeadScore(selectedLead).score})
                </p>
                <h3 className="mt-1 text-2xl font-extrabold">{selectedLead.name}</h3>
                <p className={`text-xs ${muted}`}>
                  {selectedLead.company} {selectedLead.city ? `· ${selectedLead.city}` : ""}
                </p>
              </div>
              <button
                onClick={() => setSelectedLeadId(null)}
                className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex-1 space-y-4 overflow-y-auto pr-1 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`tel:${selectedLead.phone}`}
                  onClick={() => addLeadActivity(selectedLead.id, "call", "Called lead from drawer")}
                  className="brand-bg flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-semibold text-white"
                >
                  <Phone className="h-4 w-4" /> Call {selectedLead.phone}
                </a>
                <button
                  onClick={() =>
                    sendWhatsApp(
                      selectedLead,
                      generateWhatsAppReply(selectedLead, "polite", "hinglish", state.brand.brandName)
                    )
                  }
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 font-semibold text-white"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </button>
              </div>

              {/* 1-Tap Call Outcomes */}
              <div className="grid grid-cols-2 gap-1.5">
                {["Connected ✓", "Busy", "Switched Off", "Interested 🔥"].map((o) => (
                  <button
                    key={o}
                    onClick={() => logOutcome(selectedLead, o, o.includes("Connected") || o.includes("Interested"))}
                    className={`rounded-lg border py-1.5 text-[10px] font-bold ${inputCls}`}
                  >
                    {o}
                  </button>
                ))}
              </div>

              {/* Meta CAPI Status & 1-Click Sync */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-950">
                <div>
                  <p className="font-bold">
                    {selectedLead.metaCampaign
                      ? `Meta Ad: ${selectedLead.metaCampaign}`
                      : "Meta Conversions API (CAPI)"}
                  </p>
                  <p className="text-[10px] text-indigo-800">
                    {selectedLead.metaLastSignal
                      ? `Last Signal: ${selectedLead.metaLastSignal}`
                      : "Send stage signal to train Meta AI"}
                  </p>
                </div>
                <button
                  onClick={async () => {
                    const log = await sendMetaCapiSignal(selectedLead);
                    if (log) {
                      showToast(`Meta CAPI ${log.eventName} synced (${log.mode})!`);
                    }
                  }}
                  className="brand-bg rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-white"
                >
                  Sync Meta
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={muted}>Stage</label>
                  <select
                    value={selectedLead.stage}
                    onChange={(e) =>
                      updateLead(
                        selectedLead.id,
                        { stage: e.target.value as LeadStage },
                        `Moved to ${e.target.value}`,
                        "stage"
                      )
                    }
                    className={`mt-1 w-full rounded-lg border px-2.5 py-2 font-semibold ${inputCls}`}
                  >
                    {LEAD_STAGES.map((st) => (
                      <option key={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={muted}>Assigned To</label>
                  <select
                    value={selectedLead.assignedTo}
                    onChange={(e) =>
                      updateLead(
                        selectedLead.id,
                        { assignedTo: e.target.value },
                        `Reassigned to ${e.target.value}`,
                        "system"
                      )
                    }
                    className={`mt-1 w-full rounded-lg border px-2.5 py-2 font-semibold ${inputCls}`}
                  >
                    {state.team.map((m) => (
                      <option key={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={muted}>Deal Value (₹)</label>
                  <input
                    type="number"
                    value={selectedLead.value}
                    onChange={(e) =>
                      updateLead(selectedLead.id, { value: Number(e.target.value) || 0 })
                    }
                    className={`mt-1 w-full rounded-lg border px-2.5 py-2 font-bold ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={muted}>Email</label>
                  <input
                    type="email"
                    value={selectedLead.email}
                    onChange={(e) => updateLead(selectedLead.id, { email: e.target.value })}
                    placeholder="client@email.com"
                    className={`mt-1 w-full rounded-lg border px-2.5 py-2 ${inputCls}`}
                  />
                </div>
              </div>

              <div>
                <label className={muted}>Next Follow-up</label>
                <input
                  type="datetime-local"
                  value={selectedLead.nextFollowUp}
                  onChange={(e) =>
                    updateLead(
                      selectedLead.id,
                      { nextFollowUp: e.target.value },
                      `Updated follow-up date`,
                      "system"
                    )
                  }
                  className={`mt-1 w-full rounded-lg border px-2.5 py-2 font-semibold ${inputCls}`}
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[
                    { label: "+2 hrs", iso: () => makeOffsetIso(2) },
                    { label: "Tomorrow 11 AM", iso: () => makeOffsetIso(24, 11) },
                    { label: "+3 Days", iso: () => makeOffsetIso(72, 11) },
                    { label: "Next Week", iso: () => makeOffsetIso(168, 11) },
                  ].map((c) => (
                    <button
                      key={c.label}
                      onClick={() =>
                        updateLead(selectedLead.id, { nextFollowUp: c.iso() }, `Rescheduled: ${c.label}`, "system")
                      }
                      className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-indigo-100"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={muted}>Notes</label>
                <textarea
                  rows={2}
                  value={selectedLead.notes}
                  onChange={(e) => updateLead(selectedLead.id, { notes: e.target.value })}
                  className={`mt-1 w-full rounded-lg border px-2.5 py-2 ${inputCls}`}
                />
              </div>

              <button
                onClick={() => setQuoteOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 py-2.5 font-bold text-indigo-700"
              >
                <FileText className="h-4 w-4" /> Create Trackable GST Quote
              </button>

              <div className="flex gap-2">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Log an update..."
                  className={`flex-1 rounded-lg border px-3 py-2 ${inputCls}`}
                />
                <button
                  onClick={() => {
                    if (!noteInput.trim()) return;
                    addLeadActivity(selectedLead.id, "note", noteInput.trim());
                    setNoteInput("");
                  }}
                  className="rounded-lg bg-slate-900 px-3 py-2 font-semibold text-white"
                >
                  Log
                </button>
              </div>

              <div>
                <p className="mb-2 font-bold uppercase tracking-wider text-slate-400">
                  Activity Timeline
                </p>
                <div className="space-y-2">
                  {selectedLead.activities.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-xl border p-2.5 ${
                        dark ? "border-slate-800 bg-slate-950" : "border-slate-100 bg-slate-50"
                      }`}
                    >
                      <p className="font-medium">{a.text}</p>
                      <p className={`mt-0.5 text-[10px] ${muted}`} suppressHydrationWarning>{formatDateTime(a.at)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200/30 pt-3">
              <button
                onClick={() => {
                  deleteLead(selectedLead.id);
                  setSelectedLeadId(null);
                  showToast("Lead removed");
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Lead
              </button>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                <Check className="h-3.5 w-3.5" /> Auto-saved
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ADD LEAD MODAL */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
            <button
              onClick={() => setAddOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-extrabold">Add New Lead</h3>
            <p className="text-xs text-slate-500">Duplicate phone numbers are blocked automatically.</p>
            <form onSubmit={handleAddLeadSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full Name *" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                <input required value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="Phone (10 digits) *" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input value={newCompany} onChange={(e) => setNewCompany(e.target.value)} placeholder="Company" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                <input value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder="City" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              </div>
              <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Email (optional)" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input type="number" value={newValue} onChange={(e) => setNewValue(Number(e.target.value))} placeholder="Deal ₹" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                <select value={newSource} onChange={(e) => setNewSource(e.target.value as LeadSource)} className="rounded-xl border border-slate-200 px-2 py-2.5 text-xs">
                  <option>Manual</option>
                  <option>IndiaMART</option>
                  <option>Facebook Ads</option>
                  <option>WhatsApp</option>
                  <option>Website Form</option>
                </select>
                <select value={newStage} onChange={(e) => setNewStage(e.target.value as LeadStage)} className="rounded-xl border border-slate-200 px-2 py-2.5 text-xs">
                  {LEAD_STAGES.map((st) => (
                    <option key={st}>{st}</option>
                  ))}
                </select>
              </div>
              <input type="datetime-local" value={newFollowUp} onChange={(e) => setNewFollowUp(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              <textarea rows={2} value={newNotes} onChange={(e) => setNewNotes(e.target.value)} placeholder="Notes..." className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              <button type="submit" className="brand-bg w-full rounded-xl py-3 text-sm font-semibold text-white">
                Save & Auto-Assign Lead
              </button>
            </form>
          </div>
        </div>
      )}

      <VoiceLeadModal
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onSave={(data) => {
          const res = addLead(data);
          if (!res.added && res.duplicate) {
            showToast(`Duplicate blocked! Already exists: ${res.duplicate.name}`);
          } else {
            showToast(`🎤 Voice lead saved & assigned to ${res.lead?.assignedTo}!`);
          }
        }}
      />

      <SmartPasteModal
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onSave={(data) => {
          const res = addLead(data);
          if (!res.added && res.duplicate) {
            showToast(`Duplicate blocked! Already exists: ${res.duplicate.name}`);
          } else {
            showToast(`📋 Extracted lead saved & assigned to ${res.lead?.assignedTo}!`);
          }
        }}
      />

      <QuoteModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        leads={state.leads}
        defaultLeadId={selectedLead?.id}
        onCreate={(data) => {
          const q = createQuotation(data);
          showToast(`Trackable Quote #${q.quoteNumber} created!`);
          setTab("quotes");
        }}
      />
    </div>
  );
}
