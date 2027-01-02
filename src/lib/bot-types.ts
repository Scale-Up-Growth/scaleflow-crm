export type BotIndustryKey =
  | "real_estate"
  | "agency"
  | "clinic"
  | "coaching"
  | "hotel"
  | "b2b";

export type BotChannelMode = "website" | "whatsapp" | "instagram" | "voice_qr";

export type BotSalesStyle = "advisor" | "roi_closer" | "urgency";

export interface BotProductItem {
  id: string;
  name: string;
  price: number;
  billingLabel: string;
  benefit: string;
  lossWithout: string;
}

export interface BotObjection {
  id: string;
  trigger: string;
  response: string;
}

export interface InstagramTrigger {
  id: string;
  keyword: string;
  commentReply: string;
  dmOpening: string;
}

export interface BotQrLocation {
  id: string;
  label: string;
  placement: string;
  scans: number;
}

export interface UnansweredQuestion {
  id: string;
  question: string;
  askedAt: string;
}

export interface BotLead {
  id: string;
  name: string;
  phone: string;
  requirement: string;
  intent: "Hot" | "Warm" | "Info";
  sourceSlug: string;
  pushedToCrm: boolean;
  createdAt: string;
}

export interface BotConfig {
  slug: string;
  industry: BotIndustryKey;
  businessName: string;
  botName: string;
  city: string;
  whatsappNumber: string;
  language: "hinglish" | "en";
  salesStyle: BotSalesStyle;
  offerBanner: string;
  welcomeMessage: string;
  products: BotProductItem[];
  objections: BotObjection[];
  // Channel-specific config
  voiceEnabled?: boolean;
  widgetLabel?: string;
  whatsappVerifyToken?: string;
  whatsappPhoneNumberId?: string;
  whatsappAccessToken?: string;
  instagramHandle?: string;
  instagramVerifyToken?: string;
  instagramTriggers?: InstagramTrigger[];
  qrLocations?: BotQrLocation[];
  // Master Business Brain fields
  address?: string;
  timings?: string;
  usp?: string;
  websiteUrl?: string;
  unansweredQuestions?: UnansweredQuestion[];
}

export interface BotWorkspaceState {
  config: BotConfig;
  leads: BotLead[];
  totalConversations: number;
  objectionsHandled: number;
}
