export type OrderType = "Dine-In" | "Takeaway" | "Direct Delivery";

export type PaymentMode = "UPI" | "Cash" | "Card" | "Credit / Udhaar";

export type KotStatus = "New" | "Cooking" | "Ready" | "Served";

export type DishTag =
  | "Jain"
  | "Less Spicy"
  | "Extra Spicy"
  | "Half Plate"
  | "Extra Cheese";

export interface MenuItem {
  id: string;
  name: string;
  category: "Starters" | "Main Course" | "Breads & Rice" | "Drinks & Desserts";
  price: number;
  veg: boolean;
  available: boolean;
  isUpsell?: boolean;
  shortDesc?: string;
}

export interface CartItem {
  key: string; // menuItemId + tags
  menuItemId: string;
  name: string;
  price: number;
  veg: boolean;
  qty: number;
  tags: DishTag[];
}

export interface RestaurantTable {
  id: string; // "T1" .. "T8"
  label: string;
  seats: number;
  status: "Free" | "Running" | "Ready";
  cart: CartItem[];
}

export interface KotTicket {
  id: string;
  kotNumber: string;
  tableId: string; // "T1" or "Takeaway" / "Delivery"
  orderType: OrderType;
  source: "POS" | "QR Menu";
  items: CartItem[];
  status: KotStatus;
  createdAt: string;
  customerNote?: string;
}

export interface RestaurantBill {
  id: string;
  billNumber: string;
  tableId: string;
  orderType: OrderType;
  customerName: string;
  customerPhone: string;
  items: CartItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  gstPercent: number;
  gstAmount: number;
  total: number;
  splitWays: number;
  paymentMode: PaymentMode;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  guestName: string;
  phone: string;
  partySize: number;
  status: "Waiting" | "Notified" | "Seated";
  createdAt: string;
}

export interface StockItem {
  id: string;
  name: string;
  unit: string;
  qty: number;
  minQty: number;
  costPerUnit: number;
}

export interface WastageEntry {
  id: string;
  itemName: string;
  qtyText: string;
  lossAmount: number;
  reason: string;
  date: string;
}

export interface PettyCashEntry {
  id: string;
  note: string;
  amount: number;
  date: string;
}

export interface AuditAlert {
  id: string;
  kind: "Discount" | "Udhaar" | "Cancel" | "Sold Out";
  text: string;
  at: string;
}

export interface DinerCustomer {
  id: string;
  name: string;
  phone: string;
  visits: number;
  totalSpend: number;
  udhaarBalance: number;
  lastVisit: string;
}

export interface RestaurantSettings {
  outletName: string;
  upiId: string;
  gstPercent: number;
  gstin: string;
  openingCash: number;
  googleReviewUrl: string;
}

export interface RestaurantAppState {
  settings: RestaurantSettings;
  menu: MenuItem[];
  tables: RestaurantTable[];
  kots: KotTicket[];
  bills: RestaurantBill[];
  waitlist: WaitlistEntry[];
  stock: StockItem[];
  wastage: WastageEntry[];
  pettyCash: PettyCashEntry[];
  audits: AuditAlert[];
  customers: DinerCustomer[];
}
