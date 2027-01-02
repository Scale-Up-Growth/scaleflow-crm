"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ACCENT_THEMES, DEFAULT_APP_STATE, DEFAULT_META_ADS_CONFIG, getPresetLeads } from "./defaults";
import { normalizePhone } from "./helpers";
import { LIVE_PRODUCT_IDS } from "./product-guides";
import { getSupabaseClient, isSupabaseConfigured, OWNER_EMAIL } from "./supabase";
import type {
  AppState,
  BlogPost,
  BrandSettings,
  Coupon,
  CustomerAccess,
  CustomerAccount,
  InboundEnquiry,
  IndustryPreset,
  Lead,
  LeadActivity,
  LeadStage,
  MetaAdsConfig,
  MetaCapiLog,
  PricingPlan,
  ProductItem,
  ProductStatus,
  Quotation,
  QuoteItem,
  SupportTicket,
  TeamMember,
  TicketCategory,
  TicketStatus,
} from "./types";

const STORAGE_KEY = "scaleflow_saas_v1";

export type CloudStatus = "connecting" | "connected" | "setup_needed" | "demo_only";

export interface AuthState {
  user: User | null;
  loading: boolean;
  isOwner: boolean;
  workspaceId: string | null;
  cloudStatus: CloudStatus;
  customerAccess: CustomerAccess | null;
}

interface AddLeadResult {
  added: boolean;
  duplicate?: Lead;
  lead?: Lead;
}

interface SignUpParams {
  email: string;
  password: string;
  name: string;
  businessName: string;
  phone: string;
  city?: string;
  businessType?: string;
  teamSize?: string;
  selectedProducts?: string[];
}

interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirm?: boolean;
}

interface AppStoreContextValue {
  state: AppState;
  hydrated: boolean;
  auth: AuthState;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (params: SignUpParams) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  refreshCloud: () => Promise<void>;
  unlockTrialProduct: (productId: string) => Promise<{ ok: boolean; error?: string }>;
  requestProductUpgrade: (productId: string, note?: string) => void;
  updateBrand: (patch: Partial<BrandSettings>) => void;
  updateProductStatus: (productId: string, status: ProductStatus) => void;
  updatePlan: (planId: string, patch: Partial<PricingPlan>) => void;
  addCoupon: (coupon: Omit<Coupon, "id">) => void;
  toggleCoupon: (id: string) => void;
  deleteCoupon: (id: string) => void;
  addLead: (
    data: Omit<Lead, "id" | "createdAt" | "lastActivityAt" | "activities" | "assignedTo"> & {
      assignedTo?: string;
    },
    allowDuplicate?: boolean
  ) => AddLeadResult;
  updateLead: (
    id: string,
    patch: Partial<Lead>,
    activityText?: string,
    actType?: LeadActivity["type"]
  ) => void;
  deleteLead: (id: string) => void;
  addLeadActivity: (id: string, type: LeadActivity["type"], text: string) => void;
  importLeadsCsv: (rows: Array<Partial<Lead>>) => { added: number; skipped: number };
  setRoundRobinEnabled: (val: boolean) => void;
  setWhatsappSettings: (patch: {
    whatsappAutoWelcome?: boolean;
    whatsappDripEnabled?: boolean;
  }) => void;
  createQuotation: (
    quote: Omit<Quotation, "id" | "quoteNumber" | "status" | "views" | "lastViewedAt" | "createdAt">
  ) => Quotation;
  recordQuoteView: (id: string) => void;
  approveQuotation: (id: string) => void;
  addCustomer: (customer: Omit<CustomerAccount, "id">) => void;
  updateCustomer: (id: string, patch: Partial<CustomerAccount>) => void;
  addEnquiry: (enquiry: Omit<InboundEnquiry, "id" | "status" | "createdAt">) => void;
  updateEnquiryStatus: (id: string, status: InboundEnquiry["status"]) => void;
  saveBlogPost: (post: BlogPost) => void;
  deleteBlogPost: (slug: string) => void;
  switchIndustryPreset: (preset: IndustryPreset) => void;
  addTeamMember: (name: string, role: string) => void;
  removeTeamMember: (id: string) => void;
  setMonthlyTarget: (amount: number) => void;
  updateMetaAdsConfig: (patch: Partial<MetaAdsConfig>) => void;
  sendMetaCapiSignal: (lead: Lead, stageOverride?: LeadStage) => Promise<MetaCapiLog | null>;
  clearMetaLogs: () => void;
  submitSupportTicket: (params: {
    productId: string;
    category: TicketCategory;
    subject: string;
    message: string;
  }) => Promise<{ ticket: SupportTicket; emailSent: boolean; whatsappSent: boolean }>;
  replySupportTicket: (
    id: string,
    patch: { status: TicketStatus; ownerReply: string }
  ) => Promise<{
    emailSent: boolean;
    whatsappSent: boolean;
    waClickLink: string;
    mailtoLink: string;
  }>;
  resetDemoData: () => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "42P01" ||
    err.code === "PGRST205" ||
    (err.message || "").toLowerCase().includes("does not exist") ||
    (err.message || "").toLowerCase().includes("could not find the table")
  );
}

function mergeProducts(loaded: ProductItem[]): ProductItem[] {
  const savedMap = new Map(loaded.map((p) => [p.id, p]));
  const result: ProductItem[] = [];
  for (const def of DEFAULT_APP_STATE.products) {
    const saved = savedMap.get(def.id);
    if (!saved) {
      result.push(def);
    } else if (def.id === "qr-checkin" && (saved.name === "QR Check-In & Attendance" || saved.status === "early_access")) {
      // Refresh split QR Check-In copy & auto-activate Live Now (unless owner hid it)
      result.push({ ...def, status: saved.status === "hidden" ? "hidden" : "live" });
    } else if (def.id === "attendance" && saved.status === "early_access") {
      // Auto-activate Smart Attendance & Leave Live Now (unless owner hid it)
      result.push({ ...def, status: "live" });
    } else if (def.id === "hrm" && (saved.status === "coming_soon" || saved.status === "early_access")) {
      // Auto-activate HRM & Team Tasks Live Now (unless owner hid it)
      result.push({ ...def, status: "live" });
    } else if (def.id === "restaurant-software" && (saved.status === "early_access" || saved.status === "coming_soon")) {
      // Auto-activate Restaurant AI & POS Live Now (unless owner hid it)
      result.push({ ...def, status: "live" });
    } else if (def.id === "hotel-management" && (saved.status === "early_access" || saved.status === "coming_soon")) {
      // Auto-activate Hotel Management Suite Live Now (unless owner hid it)
      result.push({ ...def, status: "live" });
    } else if (def.id === "ai-sales-bot" && (saved.status === "early_access" || saved.status === "coming_soon")) {
      // Auto-activate AI Website Sales Bot Live Now (unless owner hid it)
      result.push({ ...def, status: "live" });
    } else if (def.id === "whatsapp-ai-bot" && (saved.status === "early_access" || saved.status === "coming_soon")) {
      result.push({ ...def, status: "live" });
    } else if (def.id === "instagram-ai-bot" && (saved.status === "early_access" || saved.status === "coming_soon")) {
      result.push({ ...def, status: "live" });
    } else if (def.id === "voice-qr-bot" && (saved.status === "early_access" || saved.status === "coming_soon")) {
      result.push({ ...def, status: "live" });
    } else {
      result.push(saved);
    }
  }
  // Preserve any custom extra products added outside defaults
  for (const s of loaded) {
    if (!DEFAULT_APP_STATE.products.some((d) => d.id === s.id)) {
      result.push(s);
    }
  }
  return result;
}

function mergePlans(loaded: PricingPlan[]): PricingPlan[] {
  const normalized = loaded.map((pl) => ({
    ...pl,
    productId: pl.productId || "sales-crm",
  }));
  const map = new Map(normalized.map((p) => [p.id, p]));
  for (const def of DEFAULT_APP_STATE.plans) {
    if (!map.has(def.id)) normalized.push(def);
  }
  return normalized;
}

function mapLeadRow(row: Record<string, unknown>): Lead {
  return {
    id: String(row.id),
    name: String(row.name || ""),
    company: String(row.company || ""),
    phone: String(row.phone || ""),
    email: String(row.email || ""),
    city: String(row.city || ""),
    source: (row.source as Lead["source"]) || "Manual",
    stage: (row.stage as Lead["stage"]) || "New Lead",
    value: Number(row.value) || 0,
    assignedTo: String(row.assigned_to || "Owner"),
    nextFollowUp: String(row.next_follow_up || ""),
    notes: String(row.notes || ""),
    createdAt: String(row.created_at || new Date().toISOString()),
    lastActivityAt: String(row.last_activity_at || new Date().toISOString()),
    activities: Array.isArray(row.activities) ? (row.activities as LeadActivity[]) : [],
  };
}

function mapQuoteRow(row: Record<string, unknown>): Quotation {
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

function leadToRow(lead: Lead, workspaceId: string) {
  return {
    id: lead.id,
    workspace_id: workspaceId,
    name: lead.name,
    company: lead.company,
    phone: lead.phone,
    email: lead.email,
    city: lead.city,
    source: lead.source,
    stage: lead.stage,
    value: Math.round(Number(lead.value) || 0),
    assigned_to: lead.assignedTo,
    next_follow_up: lead.nextFollowUp,
    notes: lead.notes,
    activities: lead.activities,
    created_at: lead.createdAt,
    last_activity_at: lead.lastActivityAt,
  };
}

function quoteToRow(q: Quotation, workspaceId: string) {
  return {
    id: q.id,
    workspace_id: workspaceId,
    quote_number: q.quoteNumber,
    lead_id: q.leadId,
    customer_name: q.customerName,
    customer_company: q.customerCompany,
    customer_phone: q.customerPhone,
    items: q.items,
    gst_percent: q.gstPercent,
    status: q.status,
    views: q.views,
    last_viewed_at: q.lastViewedAt,
    created_at: q.createdAt,
  };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_APP_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [auth, setAuth] = useState<AuthState>({
    user: null,
    loading: isSupabaseConfigured(),
    isOwner: false,
    workspaceId: null,
    cloudStatus: isSupabaseConfigured() ? "connecting" : "demo_only",
    customerAccess: null,
  });

  // Hydrate initial local fallback state
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
          brand: { ...prev.brand, ...(parsed.brand || {}) },
          products: Array.isArray(parsed.products)
            ? mergeProducts(parsed.products)
            : prev.products,
          plans: Array.isArray(parsed.plans) ? mergePlans(parsed.plans) : prev.plans,
          metaAds: { ...DEFAULT_META_ADS_CONFIG, ...(parsed.metaAds || {}) },
          metaLogs: Array.isArray(parsed.metaLogs) ? parsed.metaLogs : [],
          tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
        }));
      }
    } catch {
      // keep defaults
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist to localStorage for instant demo / offline cache
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  // Cross-tab sync for local demo mode
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as AppState;
          setState(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Apply dynamic brand accent CSS variables globally
  useEffect(() => {
    const theme = ACCENT_THEMES[state.brand.accentColor] || ACCENT_THEMES.indigo;
    const root = document.documentElement;
    root.style.setProperty("--brand", theme.brand);
    root.style.setProperty("--brand-hover", theme.hover);
    root.style.setProperty("--brand-soft", theme.soft);
    root.style.setProperty("--brand-line", theme.line);
  }, [state.brand.accentColor]);

  const loadCloudData = useCallback(async (currentUser: User | null) => {
    const sb = getSupabaseClient();
    if (!sb) {
      setAuth({
        user: null,
        loading: false,
        isOwner: false,
        workspaceId: null,
        cloudStatus: "demo_only",
        customerAccess: null,
      });
      return;
    }

    const email = (currentUser?.email || "").trim().toLowerCase();
    const isOwner = Boolean(currentUser && email === OWNER_EMAIL);

    // 1. Fetch public site_config
    const { data: cfg, error: cfgErr } = await sb
      .from("site_config")
      .select("*")
      .eq("id", "main")
      .maybeSingle();

    if (isMissingTableError(cfgErr)) {
      setAuth({
        user: currentUser,
        loading: false,
        isOwner,
        workspaceId: null,
        cloudStatus: "setup_needed",
        customerAccess: null,
      });
      return;
    }

    if (cfg) {
      setState((prev) => ({
        ...prev,
        brand: { ...prev.brand, ...(cfg.brand as Partial<BrandSettings>) },
        products: Array.isArray(cfg.products)
          ? mergeProducts(cfg.products as ProductItem[])
          : prev.products,
        plans: Array.isArray(cfg.plans)
          ? mergePlans(cfg.plans as PricingPlan[])
          : prev.plans,
        coupons: Array.isArray(cfg.coupons) ? (cfg.coupons as Coupon[]) : prev.coupons,
        blogPosts: Array.isArray(cfg.blog_posts) ? (cfg.blog_posts as BlogPost[]) : prev.blogPosts,
      }));
    } else if (isOwner) {
      // Seed initial site_config for brand new Supabase DB
      await sb.from("site_config").upsert({
        id: "main",
        brand: DEFAULT_APP_STATE.brand,
        products: DEFAULT_APP_STATE.products,
        plans: DEFAULT_APP_STATE.plans,
        coupons: DEFAULT_APP_STATE.coupons,
        blog_posts: DEFAULT_APP_STATE.blogPosts,
        updated_at: new Date().toISOString(),
      });
    }

    let workspaceId: string | null = null;

    // 2. If signed in, fetch or create tenant workspace + leads + quotations
    if (currentUser) {
      const { data: existingWs, error: wsErr } = await sb
        .from("workspaces")
        .select("*")
        .eq("owner_user_id", currentUser.id)
        .maybeSingle();

      if (isMissingTableError(wsErr)) {
        setAuth({
          user: currentUser,
          loading: false,
          isOwner,
          workspaceId: null,
          cloudStatus: "setup_needed",
          customerAccess: null,
        });
        return;
      }

      if (existingWs) {
        workspaceId = String(existingWs.id);
        setState((prev) => ({
          ...prev,
          industryPreset: (existingWs.industry_preset as IndustryPreset) || "msme",
          roundRobinEnabled: Boolean(existingWs.round_robin_enabled),
          roundRobinIndex: Number(existingWs.round_robin_index) || 0,
          team:
            Array.isArray(existingWs.team) && existingWs.team.length > 0
              ? (existingWs.team as TeamMember[])
              : DEFAULT_APP_STATE.team,
          whatsappAutoWelcome: Boolean(existingWs.whatsapp_auto_welcome),
          whatsappDripEnabled: Boolean(existingWs.whatsapp_drip_enabled),
        }));
      } else {
        const meta = (currentUser.user_metadata || {}) as Record<string, string>;
        const { data: createdWs } = await sb
          .from("workspaces")
          .insert({
            owner_user_id: currentUser.id,
            business_name: meta.business_name || "My Business",
            industry_preset: "msme",
            round_robin_enabled: true,
            round_robin_index: 0,
            team: DEFAULT_APP_STATE.team,
            whatsapp_auto_welcome: true,
            whatsapp_drip_enabled: true,
          })
          .select("*")
          .single();

        if (createdWs) {
          workspaceId = String(createdWs.id);
          // Seed starter sample leads so new accounts immediately see working CRM
          const starterLeads = getPresetLeads("msme").map((l) => ({
            ...l,
            id: `${l.id}-${workspaceId!.slice(0, 6)}`,
          }));
          await sb.from("leads").insert(starterLeads.map((l) => leadToRow(l, workspaceId!)));
        }
      }

      if (workspaceId) {
        const [{ data: leadRows }, { data: quoteRows }] = await Promise.all([
          sb
            .from("leads")
            .select("*")
            .eq("workspace_id", workspaceId)
            .order("created_at", { ascending: false }),
          sb
            .from("quotations")
            .select("*")
            .eq("workspace_id", workspaceId)
            .order("created_at", { ascending: false }),
        ]);

        if (leadRows) {
          setState((prev) => ({
            ...prev,
            leads: leadRows.map((r) => mapLeadRow(r as Record<string, unknown>)),
          }));
        }
        if (quoteRows) {
          setState((prev) => ({
            ...prev,
            quotations: quoteRows.map((r) => mapQuoteRow(r as Record<string, unknown>)),
          }));
        }
      }

      // 3. If platform owner, load SaaS Customers & Inbound Enquiries
      if (isOwner) {
        const [{ data: custRows }, { data: enqRows }] = await Promise.all([
          sb.from("saas_customers").select("*").order("joined_at", { ascending: false }),
          sb.from("inbound_enquiries").select("*").order("created_at", { ascending: false }),
        ]);

        if (custRows) {
          setState((prev) => ({
            ...prev,
            customers: custRows.map((r) => ({
              id: String(r.id),
              ownerName: String(r.owner_name || ""),
              businessName: String(r.business_name || ""),
              phone: String(r.phone || ""),
              email: String(r.email || ""),
              city: String(r.city || ""),
              gstin: String(r.gstin || ""),
              planId: String(r.plan_id || "growth"),
              productIds: Array.isArray(r.product_ids) && r.product_ids.length > 0
                ? (r.product_ids as string[])
                : ["sales-crm"],
              billingCycle: (r.billing_cycle as "monthly" | "annual") || "annual",
              amountPaid: Number(r.amount_paid) || 0,
              status: (r.status as CustomerAccount["status"]) || "Trial",
              usersCount: Number(r.users_count) || 1,
              joinedAt: String(r.joined_at || new Date().toISOString()),
              expiresAt: String(r.expires_at || new Date().toISOString()),
            })),
          }));
        }

        if (enqRows) {
          setState((prev) => ({
            ...prev,
            enquiries: enqRows.map((r) => ({
              id: String(r.id),
              type: (r.type as InboundEnquiry["type"]) || "Demo",
              product: String(r.product || ""),
              name: String(r.name || ""),
              businessName: String(r.business_name || ""),
              phone: String(r.phone || ""),
              email: String(r.email || ""),
              city: String(r.city || ""),
              message: String(r.message || ""),
              status: (r.status as InboundEnquiry["status"]) || "New",
              createdAt: String(r.created_at || new Date().toISOString()),
            })),
          }));
        }
      }
    }

    let customerAccess: CustomerAccess | null = null;
    if (currentUser) {
      const meta = (currentUser.user_metadata || {}) as Record<string, unknown>;
      const metaProducts = Array.isArray(meta.selected_products)
        ? (meta.selected_products as string[]).filter(Boolean)
        : ["sales-crm"];
      const trialStartIso = String(
        meta.trial_started_at || currentUser.created_at || new Date().toISOString()
      );
      const defaultExpiryIso = new Date(
        new Date(trialStartIso).getTime() + 7 * 86400000
      ).toISOString();

      if (isOwner) {
        customerAccess = {
          status: "Active",
          productIds: [...LIVE_PRODUCT_IDS],
          planId: "scale",
          expiresAt: new Date(Date.now() + 3650 * 86400000).toISOString(),
          daysLeft: 3650,
          businessName: String(meta.business_name || "Owner Master Workspace"),
          ownerName: String(meta.full_name || "Platform Owner"),
          phone: String(meta.phone || ""),
          city: String(meta.city || "India"),
          businessType: String(meta.business_type || "SaaS Platform Owner"),
          teamSize: String(meta.team_size || "All Access"),
          source: "owner",
        };
      } else {
        let custRow: Record<string, unknown> | null = null;
        try {
          const { data: row } = await sb
            .from("saas_customers")
            .select("*")
            .ilike("email", email)
            .maybeSingle();
          if (row) custRow = row as Record<string, unknown>;
        } catch {
          custRow = null;
        }

        if (custRow) {
          const expIso = String(custRow.expires_at || defaultExpiryIso);
          const msLeft = new Date(expIso).getTime() - Date.now();
          const daysLeft = Math.max(0, Math.ceil(msLeft / 86400000));
          const rawStatus = String(custRow.status || "Trial") as CustomerAccount["status"];
          const resolvedStatus: CustomerAccess["status"] =
            rawStatus === "Trial" && msLeft < 0 ? "Expired" : rawStatus;
          const rowProducts = Array.isArray(custRow.product_ids) && custRow.product_ids.length > 0
            ? (custRow.product_ids as string[])
            : metaProducts;

          customerAccess = {
            status: resolvedStatus,
            productIds: rowProducts,
            planId: String(custRow.plan_id || "growth"),
            expiresAt: expIso,
            daysLeft,
            businessName: String(custRow.business_name || meta.business_name || "My Business"),
            ownerName: String(custRow.owner_name || meta.full_name || "Business Owner"),
            phone: String(custRow.phone || meta.phone || ""),
            city: String(custRow.city || meta.city || ""),
            businessType: String(meta.business_type || ""),
            teamSize: String(meta.team_size || ""),
            source: "cloud",
          };
        } else {
          // Ensure confirmed users auto-register in Owner Admin Customers list on first login
          const rpcV2 = await sb.rpc("register_trial_customer_v2", {
            p_owner_name: String(meta.full_name || "New User"),
            p_business_name: String(meta.business_name || "My Business"),
            p_email: email,
            p_phone: String(meta.phone || ""),
            p_city: String(meta.city || ""),
            p_product_ids: metaProducts,
            p_users_count: Number.parseInt(String(meta.team_size || "1"), 10) || 1,
          });
          if (rpcV2.error) {
            await sb.rpc("register_trial_customer", {
              p_owner_name: String(meta.full_name || "New User"),
              p_business_name: String(meta.business_name || "My Business"),
              p_email: email,
              p_phone: String(meta.phone || ""),
            });
          }

          const msLeft = new Date(defaultExpiryIso).getTime() - Date.now();
          const daysLeft = Math.max(0, Math.ceil(msLeft / 86400000));
          customerAccess = {
            status: msLeft < 0 ? "Expired" : "Trial",
            productIds: metaProducts,
            planId: "growth",
            expiresAt: defaultExpiryIso,
            daysLeft,
            businessName: String(meta.business_name || "My Business"),
            ownerName: String(meta.full_name || "Business Owner"),
            phone: String(meta.phone || ""),
            city: String(meta.city || ""),
            businessType: String(meta.business_type || ""),
            teamSize: String(meta.team_size || ""),
            source: "metadata",
          };
        }
      }
    }

    // 4. Fetch support tickets (owner gets all, customer gets own via RLS)
    if (currentUser) {
      try {
        const { data: ticketRows, error: tErr } = await sb
          .from("support_tickets")
          .select("*")
          .order("created_at", { ascending: false });
        if (!tErr && Array.isArray(ticketRows)) {
          setState((prev) => ({
            ...prev,
            tickets: ticketRows.map((r) => ({
              id: String(r.id),
              ticketCode: String(r.ticket_code || ""),
              userEmail: String(r.user_email || ""),
              ownerName: String(r.owner_name || ""),
              businessName: String(r.business_name || ""),
              phone: String(r.phone || ""),
              productId: String(r.product_id || "general"),
              category: (r.category as TicketCategory) || "Bug / Glitch",
              subject: String(r.subject || ""),
              message: String(r.message || ""),
              status: (r.status as TicketStatus) || "Open",
              ownerReply: String(r.owner_reply || ""),
              repliedAt: r.replied_at ? String(r.replied_at) : null,
              notifiedEmail: Boolean(r.notified_email),
              notifiedWhatsapp: Boolean(r.notified_whatsapp),
              createdAt: String(r.created_at || new Date().toISOString()),
            })),
          }));
        }
      } catch {
        // table not yet created — fall back cleanly to localStorage
      }
    }

    setAuth({
      user: currentUser,
      loading: false,
      isOwner,
      workspaceId,
      cloudStatus: "connected",
      customerAccess,
    });
  }, []);

  // Init auth session & subscription
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) return;

    let active = true;
    sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      loadCloudData(data.session?.user || null);
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      loadCloudData(session?.user || null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadCloudData]);

  const refreshCloud = useCallback(async () => {
    await loadCloudData(auth.user);
  }, [auth.user, loadCloudData]);

  const syncSiteConfig = useCallback(
    (next: AppState) => {
      const sb = getSupabaseClient();
      if (!sb || !auth.isOwner || auth.cloudStatus !== "connected") return;
      void sb.from("site_config").upsert({
        id: "main",
        brand: next.brand,
        products: next.products,
        plans: next.plans,
        coupons: next.coupons,
        blog_posts: next.blogPosts,
        updated_at: new Date().toISOString(),
      });
    },
    [auth.isOwner, auth.cloudStatus]
  );

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    const sb = getSupabaseClient();
    if (!sb) return { ok: false, error: "Supabase not configured." };
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const signUp = useCallback(async (params: SignUpParams): Promise<AuthActionResult> => {
    const sb = getSupabaseClient();
    if (!sb) return { ok: false, error: "Supabase not configured." };
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanName = params.name.trim();
    const cleanBiz = params.businessName.trim();
    const cleanPhone = params.phone.trim();
    const cleanCity = (params.city || "").trim();
    const cleanType = (params.businessType || "").trim();
    const cleanTeam = (params.teamSize || "").trim();
    const selectedProducts =
      params.selectedProducts && params.selectedProducts.length > 0
        ? params.selectedProducts
        : ["sales-crm"];
    const trialStartedAt = new Date().toISOString();

    const { data, error } = await sb.auth.signUp({
      email: cleanEmail,
      password: params.password,
      options: {
        data: {
          full_name: cleanName,
          business_name: cleanBiz,
          phone: cleanPhone,
          city: cleanCity,
          business_type: cleanType,
          team_size: cleanTeam,
          selected_products: selectedProducts,
          trial_started_at: trialStartedAt,
        },
      },
    });
    if (error) return { ok: false, error: error.message };

    // Always capture rich trial lead inside Owner Admin inbound_enquiries (works even if email confirmation is ON)
    const enquiryRow = {
      id: makeId("enq"),
      type: "Demo",
      product: selectedProducts.join(", "),
      name: cleanName,
      business_name: cleanBiz,
      phone: cleanPhone,
      email: cleanEmail,
      city: cleanCity,
      message: `7-Day Free Trial Signup | Industry: ${cleanType || "Not set"} | Team: ${cleanTeam || "Not set"} | Products: ${selectedProducts.join(", ")}`,
      status: "New",
      created_at: trialStartedAt,
    };
    void sb.from("inbound_enquiries").insert(enquiryRow);

    // If session is active immediately (confirm email disabled), register in owner customers list
    if (data.session) {
      const rpcV2 = await sb.rpc("register_trial_customer_v2", {
        p_owner_name: cleanName,
        p_business_name: cleanBiz,
        p_email: cleanEmail,
        p_phone: cleanPhone,
        p_city: cleanCity,
        p_product_ids: selectedProducts,
        p_users_count: Number.parseInt(cleanTeam || "1", 10) || 1,
      });
      if (rpcV2.error) {
        await sb.rpc("register_trial_customer", {
          p_owner_name: cleanName,
          p_business_name: cleanBiz,
          p_email: cleanEmail,
          p_phone: cleanPhone,
        });
      }
      return { ok: true, needsEmailConfirm: false };
    }
    return { ok: true, needsEmailConfirm: true };
  }, []);

  const unlockTrialProduct = useCallback(
    async (productId: string): Promise<{ ok: boolean; error?: string }> => {
      const sb = getSupabaseClient();
      if (!auth.user || !auth.customerAccess) {
        return { ok: false, error: "Please sign in first." };
      }
      if (!auth.isOwner && auth.customerAccess.status !== "Trial") {
        return { ok: false, error: "Upgrade required to unlock additional products." };
      }
      const nextIds = Array.from(new Set([...auth.customerAccess.productIds, productId]));
      setAuth((prev) =>
        prev.customerAccess
          ? {
              ...prev,
              customerAccess: { ...prev.customerAccess, productIds: nextIds },
            }
          : prev
      );
      if (sb) {
        void sb.auth.updateUser({ data: { selected_products: nextIds } });
        void sb.rpc("unlock_trial_product", { p_product_id: productId });
      }
      return { ok: true };
    },
    [auth.user, auth.customerAccess, auth.isOwner]
  );

  const requestProductUpgrade = useCallback(
    (productId: string, note?: string) => {
      const prod = state.products.find((p) => p.id === productId);
      const created: InboundEnquiry = {
        id: makeId("enq"),
        type: "Demo",
        product: prod?.name || productId,
        name: auth.customerAccess?.ownerName || auth.user?.email || "Customer",
        businessName: auth.customerAccess?.businessName || "",
        phone: auth.customerAccess?.phone || "",
        email: auth.user?.email || "",
        city: auth.customerAccess?.city || "",
        message:
          note ||
          `Upgrade / Unlock request from Customer Dashboard for ${prod?.name || productId}.`,
        status: "New",
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        enquiries: [created, ...prev.enquiries],
      }));
      const sb = getSupabaseClient();
      if (sb) {
        void sb.from("inbound_enquiries").insert({
          id: created.id,
          type: created.type,
          product: created.product,
          name: created.name,
          business_name: created.businessName,
          phone: created.phone,
          email: created.email,
          city: created.city,
          message: created.message,
          status: created.status,
          created_at: created.createdAt,
        });
      }
    },
    [state.products, auth.customerAccess, auth.user]
  );

  const signOut = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) return;
    await sb.auth.signOut();
  }, []);

  // --- Site Config / Owner Mutations ---
  const updateBrand = useCallback(
    (patch: Partial<BrandSettings>) => {
      setState((prev) => {
        const next = { ...prev, brand: { ...prev.brand, ...patch } };
        syncSiteConfig(next);
        return next;
      });
    },
    [syncSiteConfig]
  );

  const updateProductStatus = useCallback(
    (productId: string, status: ProductStatus) => {
      setState((prev) => {
        const next = {
          ...prev,
          products: prev.products.map((p) => (p.id === productId ? { ...p, status } : p)),
        };
        syncSiteConfig(next);
        return next;
      });
    },
    [syncSiteConfig]
  );

  const updatePlan = useCallback(
    (planId: string, patch: Partial<PricingPlan>) => {
      setState((prev) => {
        const next = {
          ...prev,
          plans: prev.plans.map((pl) => (pl.id === planId ? { ...pl, ...patch } : pl)),
        };
        syncSiteConfig(next);
        return next;
      });
    },
    [syncSiteConfig]
  );

  const addCoupon = useCallback(
    (coupon: Omit<Coupon, "id">) => {
      setState((prev) => {
        const next = {
          ...prev,
          coupons: [
            { ...coupon, id: makeId("cpn"), code: coupon.code.toUpperCase().trim() },
            ...prev.coupons,
          ],
        };
        syncSiteConfig(next);
        return next;
      });
    },
    [syncSiteConfig]
  );

  const toggleCoupon = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          coupons: prev.coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
        };
        syncSiteConfig(next);
        return next;
      });
    },
    [syncSiteConfig]
  );

  const deleteCoupon = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          coupons: prev.coupons.filter((c) => c.id !== id),
        };
        syncSiteConfig(next);
        return next;
      });
    },
    [syncSiteConfig]
  );

  const saveBlogPost = useCallback(
    (post: BlogPost) => {
      setState((prev) => {
        const exists = prev.blogPosts.some((b) => b.slug === post.slug);
        const next = {
          ...prev,
          blogPosts: exists
            ? prev.blogPosts.map((b) => (b.slug === post.slug ? post : b))
            : [post, ...prev.blogPosts],
        };
        syncSiteConfig(next);
        return next;
      });
    },
    [syncSiteConfig]
  );

  const deleteBlogPost = useCallback(
    (slug: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          blogPosts: prev.blogPosts.filter((b) => b.slug !== slug),
        };
        syncSiteConfig(next);
        return next;
      });
    },
    [syncSiteConfig]
  );

  // --- Tenant CRM Mutations ---
  const addLead = useCallback(
    (
      data: Omit<Lead, "id" | "createdAt" | "lastActivityAt" | "activities" | "assignedTo"> & {
        assignedTo?: string;
      },
      allowDuplicate = false
    ): AddLeadResult => {
      const incomingPhone = normalizePhone(data.phone || "");
      if (!allowDuplicate && incomingPhone.length >= 10) {
        const dup = state.leads.find((l) => normalizePhone(l.phone) === incomingPhone);
        if (dup) {
          return { added: false, duplicate: dup };
        }
      }

      const now = new Date().toISOString();
      const autoAssignee =
        data.assignedTo ||
        (state.roundRobinEnabled && state.team.length > 0
          ? state.team[state.roundRobinIndex % state.team.length].name
          : state.team[0]?.name || "Owner");

      const newLead: Lead = {
        ...data,
        id: makeId("lead"),
        assignedTo: autoAssignee,
        createdAt: now,
        lastActivityAt: now,
        activities: [
          {
            id: makeId("act"),
            type: "system",
            text: `Lead created via ${data.source} — assigned to ${autoAssignee}`,
            at: now,
          },
        ],
      };

      const nextRrIdx = state.roundRobinEnabled
        ? state.roundRobinIndex + 1
        : state.roundRobinIndex;

      setState((prev) => ({
        ...prev,
        roundRobinIndex: nextRrIdx,
        leads: [newLead, ...prev.leads],
      }));

      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
        void sb.from("leads").insert(leadToRow(newLead, auth.workspaceId));
        void sb
          .from("workspaces")
          .update({ round_robin_index: nextRrIdx })
          .eq("id", auth.workspaceId);
      }

      return { added: true, lead: newLead };
    },
    [
      state.leads,
      state.roundRobinEnabled,
      state.roundRobinIndex,
      state.team,
      auth.workspaceId,
      auth.cloudStatus,
    ]
  );

  const updateLead = useCallback(
    (
      id: string,
      patch: Partial<Lead>,
      activityText?: string,
      actType: LeadActivity["type"] = "note"
    ) => {
      const now = new Date().toISOString();
      const existing = state.leads.find((l) => l.id === id);
      const nextAct = activityText
        ? { id: makeId("act"), type: actType, text: activityText, at: now }
        : null;
      const computedLead: Lead | null = existing
        ? {
            ...existing,
            ...patch,
            lastActivityAt: now,
            activities: nextAct ? [nextAct, ...existing.activities] : existing.activities,
          }
        : null;

      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => {
          if (l.id !== id) return l;
          return {
            ...l,
            ...patch,
            lastActivityAt: now,
            activities: nextAct ? [nextAct, ...l.activities] : l.activities,
          };
        }),
      }));

      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected" && computedLead) {
        void sb.from("leads").upsert(leadToRow(computedLead, auth.workspaceId));
      }

      // Auto-send Meta CAPI signal when lead stage moves to a mapped event!
      const cfg = state.metaAds || DEFAULT_META_ADS_CONFIG;
      if (
        computedLead &&
        patch.stage &&
        cfg.enabled &&
        cfg.autoSyncOnStageChange &&
        cfg.stageEventMap?.[patch.stage]
      ) {
        const targetLead = computedLead;
        const evName = cfg.stageEventMap[patch.stage]!;
        void fetch("/api/meta/capi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pixelId: cfg.pixelId,
            accessToken: cfg.accessToken,
            testEventCode: cfg.testEventCode,
            eventName: evName,
            stage: patch.stage,
            leadId: targetLead.id,
            metaLeadId: targetLead.metaLeadId,
            name: targetLead.name,
            phone: targetLead.phone,
            email: targetLead.email,
            value: targetLead.value,
            crmName: state.brand.brandName + " CRM",
          }),
        })
          .then((r) => r.json())
          .then((res) => {
            const log: MetaCapiLog = {
              id: makeId("mcapi"),
              leadId: targetLead.id,
              leadName: targetLead.name,
              stage: patch.stage!,
              eventName: evName,
              value: targetLead.value,
              mode: res.mode === "live" ? "live" : "sandbox",
              status: res.ok ? "sent" : "error",
              message: String(res.message || "Signal processed"),
              hashedPhonePreview: String(res.hashedPhonePreview || "none"),
              at: new Date().toISOString(),
            };
            setState((prev) => ({
              ...prev,
              metaLogs: [log, ...(prev.metaLogs || [])].slice(0, 30),
              leads: prev.leads.map((l) =>
                l.id === targetLead.id ? { ...l, metaLastSignal: `${evName} (${log.mode})` } : l
              ),
            }));
          })
          .catch(() => undefined);
      }
    },
    [auth.workspaceId, auth.cloudStatus, state.leads, state.metaAds, state.brand.brandName]
  );

  const deleteLead = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, leads: prev.leads.filter((l) => l.id !== id) }));
      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
        void sb.from("leads").delete().eq("id", id).eq("workspace_id", auth.workspaceId);
      }
    },
    [auth.workspaceId, auth.cloudStatus]
  );

  const addLeadActivity = useCallback(
    (id: string, type: LeadActivity["type"], text: string) => {
      const now = new Date().toISOString();
      let updatedLead: Lead | null = null;
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => {
          if (l.id !== id) return l;
          updatedLead = {
            ...l,
            lastActivityAt: now,
            activities: [{ id: makeId("act"), type, text, at: now }, ...l.activities],
          };
          return updatedLead;
        }),
      }));

      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected" && updatedLead) {
        void sb.from("leads").upsert(leadToRow(updatedLead, auth.workspaceId));
      }
    },
    [auth.workspaceId, auth.cloudStatus]
  );

  const importLeadsCsv = useCallback(
    (rows: Array<Partial<Lead>>) => {
      let added = 0;
      let skipped = 0;
      const insertedForCloud: Lead[] = [];
      let nextRrIdx = state.roundRobinIndex;

      setState((prev) => {
        const existingPhones = new Set(
          prev.leads.map((l) => normalizePhone(l.phone)).filter(Boolean)
        );
        const newLeads: Lead[] = [];
        let rrIdx = prev.roundRobinIndex;
        const now = new Date().toISOString();

        for (const r of rows) {
          const name = (r.name || "").trim();
          const phone = normalizePhone(r.phone || "");
          if (!name || (phone.length >= 10 && existingPhones.has(phone))) {
            skipped += 1;
            continue;
          }
          if (phone.length >= 10) existingPhones.add(phone);
          const assignee =
            prev.team.length > 0 ? prev.team[rrIdx % prev.team.length].name : "Owner";
          rrIdx += 1;
          const created: Lead = {
            id: makeId("lead"),
            name,
            company: (r.company || "").trim(),
            phone: phone || r.phone || "",
            email: (r.email || "").trim(),
            city: (r.city || "").trim(),
            source: "CSV",
            stage: "New Lead",
            value: Number(r.value) || 0,
            assignedTo: assignee,
            nextFollowUp: r.nextFollowUp || now.slice(0, 16),
            notes: (r.notes || "Imported via CSV").trim(),
            createdAt: now,
            lastActivityAt: now,
            activities: [
              { id: makeId("act"), type: "system", text: "Imported from CSV file", at: now },
            ],
          };
          newLeads.push(created);
          insertedForCloud.push(created);
          added += 1;
        }
        nextRrIdx = rrIdx;

        return {
          ...prev,
          roundRobinIndex: rrIdx,
          leads: [...newLeads, ...prev.leads],
        };
      });

      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected" && insertedForCloud.length > 0) {
        void sb
          .from("leads")
          .insert(insertedForCloud.map((l) => leadToRow(l, auth.workspaceId!)));
        void sb
          .from("workspaces")
          .update({ round_robin_index: nextRrIdx })
          .eq("id", auth.workspaceId);
      }

      return { added, skipped };
    },
    [auth.workspaceId, auth.cloudStatus, state.roundRobinIndex]
  );

  const setRoundRobinEnabled = useCallback(
    (val: boolean) => {
      setState((prev) => ({ ...prev, roundRobinEnabled: val }));
      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
        void sb
          .from("workspaces")
          .update({ round_robin_enabled: val })
          .eq("id", auth.workspaceId);
      }
    },
    [auth.workspaceId, auth.cloudStatus]
  );

  const setWhatsappSettings = useCallback(
    (patch: { whatsappAutoWelcome?: boolean; whatsappDripEnabled?: boolean }) => {
      setState((prev) => ({ ...prev, ...patch }));
      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
        const dbPatch: Record<string, boolean> = {};
        if (patch.whatsappAutoWelcome !== undefined) {
          dbPatch.whatsapp_auto_welcome = patch.whatsappAutoWelcome;
        }
        if (patch.whatsappDripEnabled !== undefined) {
          dbPatch.whatsapp_drip_enabled = patch.whatsappDripEnabled;
        }
        void sb.from("workspaces").update(dbPatch).eq("id", auth.workspaceId);
      }
    },
    [auth.workspaceId, auth.cloudStatus]
  );

  const createQuotation = useCallback(
    (
      quote: Omit<
        Quotation,
        "id" | "quoteNumber" | "status" | "views" | "lastViewedAt" | "createdAt"
      >
    ): Quotation => {
      const num = 101 + state.quotations.length + Math.floor(Math.random() * 5);
      const now = new Date().toISOString();
      const created: Quotation = {
        ...quote,
        id: makeId("qt"),
        quoteNumber: `QT-2026-${num}`,
        status: "Sent",
        views: 0,
        lastViewedAt: null,
        createdAt: now,
      };
      let updatedLead: Lead | null = null;
      setState((prev) => ({
        ...prev,
        quotations: [created, ...prev.quotations],
        leads: prev.leads.map((l) => {
          if (l.id !== quote.leadId) return l;
          updatedLead = {
            ...l,
            stage:
              l.stage === "New Lead" || l.stage === "Contacted" || l.stage === "Demo"
                ? "Quotation Sent"
                : l.stage,
            lastActivityAt: now,
            activities: [
              {
                id: makeId("act"),
                type: "quote",
                text: `Created trackable quotation #${created.quoteNumber}`,
                at: now,
              },
              ...l.activities,
            ],
          };
          return updatedLead;
        }),
      }));

      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
        void sb.from("quotations").insert(quoteToRow(created, auth.workspaceId));
        if (updatedLead) {
          void sb.from("leads").upsert(leadToRow(updatedLead, auth.workspaceId));
        }
      }

      return created;
    },
    [state.quotations.length, auth.workspaceId, auth.cloudStatus]
  );

  const recordQuoteView = useCallback((id: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.quotations.find((q) => q.id === id);
      if (!target) return prev;
      return {
        ...prev,
        quotations: prev.quotations.map((q) =>
          q.id === id
            ? {
                ...q,
                views: q.views + 1,
                status: q.status === "Approved" ? "Approved" : "Viewed",
                lastViewedAt: now,
              }
            : q
        ),
        leads: prev.leads.map((l) =>
          l.id === target.leadId
            ? {
                ...l,
                lastActivityAt: now,
                activities: [
                  {
                    id: makeId("act"),
                    type: "quote",
                    text: `👀 Buyer opened quotation #${target.quoteNumber} (view #${target.views + 1})`,
                    at: now,
                  },
                  ...l.activities,
                ],
              }
            : l
        ),
      };
    });
  }, []);

  const approveQuotation = useCallback((id: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.quotations.find((q) => q.id === id);
      if (!target) return prev;
      return {
        ...prev,
        quotations: prev.quotations.map((q) =>
          q.id === id ? { ...q, status: "Approved", lastViewedAt: now } : q
        ),
        leads: prev.leads.map((l) =>
          l.id === target.leadId
            ? {
                ...l,
                stage: "Negotiation",
                lastActivityAt: now,
                activities: [
                  {
                    id: makeId("act"),
                    type: "quote",
                    text: `✅ Buyer APPROVED quotation #${target.quoteNumber}!`,
                    at: now,
                  },
                  ...l.activities,
                ],
              }
            : l
        ),
      };
    });
  }, []);

  // --- Owner Customers & Enquiries ---
  const addCustomer = useCallback(
    (customer: Omit<CustomerAccount, "id">) => {
      const created: CustomerAccount = {
        ...customer,
        id: makeId("cust"),
        productIds:
          customer.productIds && customer.productIds.length > 0
            ? customer.productIds
            : ["sales-crm"],
      };
      setState((prev) => ({
        ...prev,
        customers: [created, ...prev.customers],
      }));
      const sb = getSupabaseClient();
      if (sb && auth.isOwner && auth.cloudStatus === "connected") {
        const basePayload = {
          id: created.id,
          owner_name: created.ownerName,
          business_name: created.businessName,
          phone: created.phone,
          email: created.email,
          city: created.city,
          gstin: created.gstin,
          plan_id: created.planId,
          billing_cycle: created.billingCycle,
          amount_paid: created.amountPaid,
          status: created.status,
          users_count: created.usersCount,
          joined_at: created.joinedAt,
          expires_at: created.expiresAt,
        };
        void sb
          .from("saas_customers")
          .insert({ ...basePayload, product_ids: created.productIds })
          .then(({ error }) => {
            if (error && (error.message || "").toLowerCase().includes("product_ids")) {
              void sb.from("saas_customers").insert(basePayload);
            }
          });
      }
    },
    [auth.isOwner, auth.cloudStatus]
  );

  const updateCustomer = useCallback(
    (id: string, patch: Partial<CustomerAccount>) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      const sb = getSupabaseClient();
      if (sb && auth.isOwner && auth.cloudStatus === "connected") {
        const dbPatch: Record<string, unknown> = {};
        if (patch.status !== undefined) dbPatch.status = patch.status;
        if (patch.expiresAt !== undefined) dbPatch.expires_at = patch.expiresAt;
        if (patch.planId !== undefined) dbPatch.plan_id = patch.planId;
        if (patch.amountPaid !== undefined) dbPatch.amount_paid = patch.amountPaid;
        if (patch.productIds !== undefined) dbPatch.product_ids = patch.productIds;
        void sb
          .from("saas_customers")
          .update(dbPatch)
          .eq("id", id)
          .then(({ error }) => {
            if (error && (error.message || "").toLowerCase().includes("product_ids")) {
              const fallback = { ...dbPatch };
              delete fallback.product_ids;
              if (Object.keys(fallback).length > 0) {
                void sb.from("saas_customers").update(fallback).eq("id", id);
              }
            }
          });
      }
    },
    [auth.isOwner, auth.cloudStatus]
  );

  const addEnquiry = useCallback(
    (enquiry: Omit<InboundEnquiry, "id" | "status" | "createdAt">) => {
      const created: InboundEnquiry = {
        ...enquiry,
        id: makeId("enq"),
        status: "New",
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        enquiries: [created, ...prev.enquiries],
      }));
      const sb = getSupabaseClient();
      if (sb && auth.cloudStatus === "connected") {
        void sb.from("inbound_enquiries").insert({
          id: created.id,
          type: created.type,
          product: created.product,
          name: created.name,
          business_name: created.businessName,
          phone: created.phone,
          email: created.email,
          city: created.city,
          message: created.message,
          status: created.status,
          created_at: created.createdAt,
        });
      }
    },
    [auth.cloudStatus]
  );

  const updateEnquiryStatus = useCallback(
    (id: string, status: InboundEnquiry["status"]) => {
      setState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => (e.id === id ? { ...e, status } : e)),
      }));
      const sb = getSupabaseClient();
      if (sb && auth.isOwner && auth.cloudStatus === "connected") {
        void sb.from("inbound_enquiries").update({ status }).eq("id", id);
      }
    },
    [auth.isOwner, auth.cloudStatus]
  );

  const switchIndustryPreset = useCallback(
    (preset: IndustryPreset) => {
      const presetLeads = getPresetLeads(preset);
      setState((prev) => ({
        ...prev,
        industryPreset: preset,
        leads: presetLeads,
      }));
      const sb = getSupabaseClient();
      if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
        void sb
          .from("workspaces")
          .update({ industry_preset: preset })
          .eq("id", auth.workspaceId);
      }
    },
    [auth.workspaceId, auth.cloudStatus]
  );

  const addTeamMember = useCallback(
    (name: string, role: string) => {
      const member: TeamMember = {
        id: makeId("tm"),
        name: name.trim(),
        role: role.trim() || "Sales Rep",
      };
      setState((prev) => {
        const nextTeam = [...prev.team, member];
        const sb = getSupabaseClient();
        if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
          void sb.from("workspaces").update({ team: nextTeam }).eq("id", auth.workspaceId);
        }
        return { ...prev, team: nextTeam };
      });
    },
    [auth.workspaceId, auth.cloudStatus]
  );

  const removeTeamMember = useCallback(
    (id: string) => {
      setState((prev) => {
        if (prev.team.length <= 1) return prev;
        const nextTeam = prev.team.filter((m) => m.id !== id);
        const sb = getSupabaseClient();
        if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
          void sb.from("workspaces").update({ team: nextTeam }).eq("id", auth.workspaceId);
        }
        return { ...prev, team: nextTeam };
      });
    },
    [auth.workspaceId, auth.cloudStatus]
  );

  const setMonthlyTarget = useCallback((amount: number) => {
    setState((prev) => ({ ...prev, monthlyTarget: Math.max(0, Math.round(amount) || 0) }));
  }, []);

  const updateMetaAdsConfig = useCallback((patch: Partial<MetaAdsConfig>) => {
    setState((prev) => ({
      ...prev,
      metaAds: {
        ...DEFAULT_META_ADS_CONFIG,
        ...(prev.metaAds || {}),
        ...patch,
        stageEventMap: {
          ...DEFAULT_META_ADS_CONFIG.stageEventMap,
          ...(prev.metaAds?.stageEventMap || {}),
          ...(patch.stageEventMap || {}),
        },
      },
    }));
  }, []);

  const sendMetaCapiSignal = useCallback(
    async (lead: Lead, stageOverride?: LeadStage): Promise<MetaCapiLog | null> => {
      const cfg = state.metaAds || DEFAULT_META_ADS_CONFIG;
      const stage = stageOverride || lead.stage;
      const eventName = cfg.stageEventMap?.[stage] || "QualifiedLead";
      try {
        const res = await fetch("/api/meta/capi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pixelId: cfg.pixelId,
            accessToken: cfg.accessToken,
            testEventCode: cfg.testEventCode,
            eventName,
            stage,
            leadId: lead.id,
            metaLeadId: lead.metaLeadId,
            name: lead.name,
            phone: lead.phone,
            email: lead.email,
            value: lead.value,
            crmName: state.brand.brandName + " CRM",
          }),
        });
        const data = await res.json();
        const log: MetaCapiLog = {
          id: makeId("mcapi"),
          leadId: lead.id,
          leadName: lead.name,
          stage,
          eventName,
          value: lead.value,
          mode: data.mode === "live" ? "live" : "sandbox",
          status: data.ok ? "sent" : "error",
          message: String(data.message || "Signal processed"),
          hashedPhonePreview: String(data.hashedPhonePreview || "none"),
          at: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          metaLogs: [log, ...(prev.metaLogs || [])].slice(0, 30),
          leads: prev.leads.map((l) =>
            l.id === lead.id ? { ...l, metaLastSignal: `${eventName} (${log.mode})` } : l
          ),
        }));
        return log;
      } catch {
        return null;
      }
    },
    [state.metaAds, state.brand.brandName]
  );

  const clearMetaLogs = useCallback(() => {
    setState((prev) => ({ ...prev, metaLogs: [] }));
  }, []);

  const submitSupportTicket = useCallback(
    async (params: {
      productId: string;
      category: TicketCategory;
      subject: string;
      message: string;
    }) => {
      const code = `FIX-${Math.floor(1000 + Math.random() * 9000)}`;
      const now = new Date().toISOString();
      const ticket: SupportTicket = {
        id: makeId("tkt"),
        ticketCode: code,
        userEmail: auth.user?.email || "",
        ownerName: auth.customerAccess?.ownerName || auth.user?.email || "Customer",
        businessName: auth.customerAccess?.businessName || "",
        phone: auth.customerAccess?.phone || "",
        productId: params.productId || "general",
        category: params.category,
        subject: params.subject.trim(),
        message: params.message.trim(),
        status: "Open",
        ownerReply: "",
        repliedAt: null,
        notifiedEmail: false,
        notifiedWhatsapp: false,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        tickets: [ticket, ...(prev.tickets || [])],
      }));

      const sb = getSupabaseClient();
      if (sb && auth.cloudStatus === "connected") {
        void sb
          .from("support_tickets")
          .insert({
            id: ticket.id,
            ticket_code: ticket.ticketCode,
            user_email: ticket.userEmail,
            owner_name: ticket.ownerName,
            business_name: ticket.businessName,
            phone: ticket.phone,
            product_id: ticket.productId,
            category: ticket.category,
            subject: ticket.subject,
            message: ticket.message,
            status: ticket.status,
            owner_reply: "",
            notified_email: false,
            notified_whatsapp: false,
            created_at: ticket.createdAt,
          })
          .then(() => undefined);

        // Also mirror into inbound_enquiries so owner never misses a glitch even before Section 21 SQL
        void sb
          .from("inbound_enquiries")
          .insert({
            id: makeId("enq"),
            type: "Contact",
            product: `[${ticket.ticketCode}] ${ticket.category} · ${ticket.productId}`,
            name: ticket.ownerName,
            business_name: ticket.businessName,
            phone: ticket.phone,
            email: ticket.userEmail,
            city: auth.customerAccess?.city || "",
            message: `${ticket.subject} — ${ticket.message}`,
            status: "New",
            created_at: now,
          })
          .then(() => undefined);
      }

      let emailSent = false;
      let whatsappSent = false;
      try {
        const res = await fetch("/api/support/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "created",
            ticket,
            brandName: state.brand.brandName,
            companyEmail: state.brand.supportEmail,
            companyWhatsapp: state.brand.whatsappNumber,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { emailSent?: boolean; whatsappSent?: boolean };
          emailSent = Boolean(data.emailSent);
          whatsappSent = Boolean(data.whatsappSent);
          if (emailSent || whatsappSent) {
            setState((prev) => ({
              ...prev,
              tickets: (prev.tickets || []).map((t) =>
                t.id === ticket.id
                  ? { ...t, notifiedEmail: emailSent, notifiedWhatsapp: whatsappSent }
                  : t
              ),
            }));
          }
        }
      } catch {
        // non-blocking
      }

      return { ticket, emailSent, whatsappSent };
    },
    [auth.user, auth.customerAccess, auth.cloudStatus, state.brand.brandName, state.brand.supportEmail, state.brand.whatsappNumber]
  );

  const replySupportTicket = useCallback(
    async (id: string, patch: { status: TicketStatus; ownerReply: string }) => {
      const target = (state.tickets || []).find((t) => t.id === id);
      const repliedAt = new Date().toISOString();
      const updatedTicket: SupportTicket | null = target
        ? {
            ...target,
            status: patch.status,
            ownerReply: patch.ownerReply.trim(),
            repliedAt,
          }
        : null;

      setState((prev) => ({
        ...prev,
        tickets: (prev.tickets || []).map((t) =>
          t.id === id
            ? { ...t, status: patch.status, ownerReply: patch.ownerReply.trim(), repliedAt }
            : t
        ),
      }));

      let emailSent = false;
      let whatsappSent = false;
      let waClickLink = "";
      let mailtoLink = "";

      if (updatedTicket) {
        try {
          const res = await fetch("/api/support/notify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              event: "replied",
              ticket: updatedTicket,
              brandName: state.brand.brandName,
              companyEmail: state.brand.supportEmail,
              companyWhatsapp: state.brand.whatsappNumber,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              emailSent?: boolean;
              whatsappSent?: boolean;
              waClickLink?: string;
              mailtoLink?: string;
            };
            emailSent = Boolean(data.emailSent);
            whatsappSent = Boolean(data.whatsappSent);
            waClickLink = data.waClickLink || "";
            mailtoLink = data.mailtoLink || "";
          }
        } catch {
          // ignore
        }

        const sb = getSupabaseClient();
        if (sb && auth.isOwner && auth.cloudStatus === "connected") {
          void sb
            .from("support_tickets")
            .update({
              status: patch.status,
              owner_reply: patch.ownerReply.trim(),
              replied_at: repliedAt,
              notified_email: emailSent || target?.notifiedEmail || false,
              notified_whatsapp: whatsappSent || target?.notifiedWhatsapp || false,
            })
            .eq("id", id)
            .then(() => undefined);
        }

        if (emailSent || whatsappSent) {
          setState((prev) => ({
            ...prev,
            tickets: (prev.tickets || []).map((t) =>
              t.id === id
                ? {
                    ...t,
                    notifiedEmail: emailSent || t.notifiedEmail,
                    notifiedWhatsapp: whatsappSent || t.notifiedWhatsapp,
                  }
                : t
            ),
          }));
        }
      }

      return { emailSent, whatsappSent, waClickLink, mailtoLink };
    },
    [state.tickets, state.brand.brandName, state.brand.supportEmail, state.brand.whatsappNumber, auth.isOwner, auth.cloudStatus]
  );

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_APP_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <AppStoreContext.Provider
      value={{
        state,
        hydrated,
        auth,
        signIn,
        signUp,
        signOut,
        refreshCloud,
        unlockTrialProduct,
        requestProductUpgrade,
        updateBrand,
        updateProductStatus,
        updatePlan,
        addCoupon,
        toggleCoupon,
        deleteCoupon,
        addLead,
        updateLead,
        deleteLead,
        addLeadActivity,
        importLeadsCsv,
        setRoundRobinEnabled,
        setWhatsappSettings,
        createQuotation,
        recordQuoteView,
        approveQuotation,
        addCustomer,
        updateCustomer,
        addEnquiry,
        updateEnquiryStatus,
        saveBlogPost,
        deleteBlogPost,
        switchIndustryPreset,
        addTeamMember,
        removeTeamMember,
        setMonthlyTarget,
        updateMetaAdsConfig,
        sendMetaCapiSignal,
        clearMetaLogs,
        submitSupportTicket,
        replySupportTicket,
        resetDemoData,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }
  return ctx;
}
