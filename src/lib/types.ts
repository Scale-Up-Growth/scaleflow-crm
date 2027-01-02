export type AccentColorKey = "indigo" | "emerald" | "blue" | "violet";

export interface ProductUpdateNote {
  id: string;
  productId: string;
  title: string;
  detail: string;
  createdAt: string;
}

export interface BrandSettings {
  brandName: string;
  tagline: string;
  accentColor: AccentColorKey;
  legalEntity: string;
  gstinPlaceholder: string;
  supportPhone: string;
  whatsappNumber: string;
  supportEmail: string;
  address: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementCta: string;
  announcementHref: string;
  siteUrl: string;
  tutorialVideos?: Record<string, string>;
  productUpdates?: ProductUpdateNote[];
}

export interface CustomerAccess {
  status: "Trial" | "Active" | "VIP Free" | "Suspended" | "Expired";
  productIds: string[];
  planId: string;
  expiresAt: string;
  daysLeft: number;
  businessName: string;
  ownerName: string;
  phone: string;
  city: string;
  businessType: string;
  teamSize: string;
  source: "owner" | "cloud" | "metadata";
}

export type ProductStatus = "live" | "early_access" | "coming_soon" | "hidden";

export interface ProductFAQ {
  q: string;
  a: string;
}

export interface ProductItem {
  id: string;
  slug: string;
  name: string;
  shortTitle: string;
  tagline: string;
  description: string;
  status: ProductStatus;
  icon: "crm" | "whatsapp" | "bot" | "instagram" | "voice" | "qr" | "attendance" | "hrm" | "restaurant" | "hotel" | "seo";
  badgeText: string;
  features: { title: string; desc: string }[];
  useCases: string[];
  seoTitle: string;
  seoDescription: string;
  faqs: ProductFAQ[];
}

export interface PricingPlan {
  id: string;
  productId: string;
  name: string;
  badge: string;
  monthlyPrice: number;
  annualPrice: number;
  annualOnly: boolean;
  tagline: string;
  features: string[];
  highlighted: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  productId?: string; // "all" or specific product id
  type: "percent" | "flat";
  value: number;
  active: boolean;
  expiryDate: string;
  description: string;
}

export type LeadSource =
  | "IndiaMART"
  | "Facebook Ads"
  | "Website Form"
  | "WhatsApp"
  | "Voice AI"
  | "Manual"
  | "CSV";

export type LeadStage =
  | "New Lead"
  | "Contacted"
  | "Demo"
  | "Quotation Sent"
  | "Negotiation"
  | "Won"
  | "Lost";

export interface LeadActivity {
  id: string;
  type: "call" | "whatsapp" | "note" | "quote" | "stage" | "system";
  text: string;
  at: string;
}

export interface Lead {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  city: string;
  source: LeadSource;
  stage: LeadStage;
  value: number;
  assignedTo: string;
  nextFollowUp: string; // YYYY-MM-DDTHH:mm
  notes: string;
  createdAt: string;
  lastActivityAt: string;
  activities: LeadActivity[];
  metaLeadId?: string;
  metaCampaign?: string;
  metaLastSignal?: string;
}

export interface MetaAdsConfig {
  enabled: boolean;
  pixelId: string;
  accessToken: string;
  verifyToken: string;
  testEventCode: string;
  autoSyncOnStageChange: boolean;
  stageEventMap: Partial<Record<LeadStage, string>>;
}

export interface MetaCapiLog {
  id: string;
  leadId: string;
  leadName: string;
  stage: LeadStage;
  eventName: string;
  value: number;
  mode: "live" | "sandbox";
  status: "sent" | "error";
  message: string;
  hashedPhonePreview: string;
  at: string;
}

export interface QuoteItem {
  desc: string;
  qty: number;
  rate: number;
}

export interface Quotation {
  id: string;
  quoteNumber: string;
  leadId: string;
  customerName: string;
  customerCompany: string;
  customerPhone: string;
  items: QuoteItem[];
  gstPercent: number;
  status: "Sent" | "Viewed" | "Approved";
  views: number;
  lastViewedAt: string | null;
  createdAt: string;
}

export interface CustomerAccount {
  id: string;
  ownerName: string;
  businessName: string;
  phone: string;
  email: string;
  city: string;
  gstin: string;
  planId: string;
  productIds?: string[];
  billingCycle: "monthly" | "annual";
  amountPaid: number;
  status: "Active" | "Trial" | "Suspended" | "VIP Free";
  usersCount: number;
  joinedAt: string;
  expiresAt: string;
}

export interface InboundEnquiry {
  id: string;
  type: "Demo" | "Waitlist" | "Contact";
  product: string;
  name: string;
  businessName: string;
  phone: string;
  email: string;
  city: string;
  message: string;
  status: "New" | "Demo Done" | "Paid";
  createdAt: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  publishedAt: string;
  readTime: string;
  published: boolean;
  content: string[];
}

export type IndustryPreset = "msme" | "real_estate" | "agency" | "hospitality";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
}

export type TicketCategory =
  | "Bug / Glitch"
  | "Feature Request"
  | "Setup Help"
  | "Feedback";

export type TicketStatus = "Open" | "In Progress" | "Fixed in 24h ✓";

export interface SupportTicket {
  id: string;
  ticketCode: string;
  userEmail: string;
  ownerName: string;
  businessName: string;
  phone: string;
  productId: string;
  category: TicketCategory;
  subject: string;
  message: string;
  status: TicketStatus;
  ownerReply: string;
  repliedAt: string | null;
  notifiedEmail: boolean;
  notifiedWhatsapp: boolean;
  createdAt: string;
}

export interface AppState {
  brand: BrandSettings;
  products: ProductItem[];
  plans: PricingPlan[];
  coupons: Coupon[];
  team: TeamMember[];
  industryPreset: IndustryPreset;
  roundRobinEnabled: boolean;
  roundRobinIndex: number;
  leads: Lead[];
  quotations: Quotation[];
  customers: CustomerAccount[];
  enquiries: InboundEnquiry[];
  blogPosts: BlogPost[];
  whatsappAutoWelcome: boolean;
  whatsappDripEnabled: boolean;
  monthlyTarget?: number;
  metaAds?: MetaAdsConfig;
  metaLogs?: MetaCapiLog[];
  tickets?: SupportTicket[];
}
