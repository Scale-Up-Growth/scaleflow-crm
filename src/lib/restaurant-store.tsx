"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getIstDate } from "./attendance-store";
import { getSupabaseClient } from "./supabase";
import { useAppStore } from "./store";
import type {
  AuditAlert,
  CartItem,
  DishTag,
  KotStatus,
  KotTicket,
  MenuItem,
  OrderType,
  PaymentMode,
  PettyCashEntry,
  RestaurantAppState,
  RestaurantBill,
  RestaurantSettings,
  WastageEntry,
  WaitlistEntry,
} from "./restaurant-types";

const RESTAURANT_STORAGE_KEY = "scaleflow_restaurant_v1";

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function cartKey(menuItemId: string, tags: DishTag[]): string {
  return `${menuItemId}::${[...tags].sort().join("|")}`;
}

export function calcCartTotals(
  items: CartItem[],
  discountPercent: number,
  gstPercent: number
) {
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const safeDisc = Math.max(0, Math.min(50, Number(discountPercent) || 0));
  const discountAmount = Math.round((subtotal * safeDisc) / 100);
  const taxable = Math.max(0, subtotal - discountAmount);
  const gstAmount = Math.round((taxable * gstPercent) / 100);
  const total = taxable + gstAmount;
  return { subtotal, discountAmount, gstAmount, total };
}

function buildDefaultRestaurantState(): RestaurantAppState {
  const today = getIstDate(0);
  const nowIso = `${today}T12:15:00.000Z`;

  const settings: RestaurantSettings = {
    outletName: "Spice Route Bistro & Cafe",
    upiId: "spiceroute@upi",
    gstPercent: 5,
    gstin: "08ABCDE1234F1Z5",
    openingCash: 2500,
    googleReviewUrl: "https://g.page/r/example-restaurant-review/review",
  };

  const menu: MenuItem[] = [
    {
      id: "m-1",
      name: "Paneer Tikka Platter",
      category: "Starters",
      price: 280,
      veg: true,
      available: true,
      shortDesc: "Smoky tandoori cottage cheese",
    },
    {
      id: "m-2",
      name: "Crispy Chilli Potato",
      category: "Starters",
      price: 190,
      veg: true,
      available: true,
      shortDesc: "Honey-chilli tossed fries",
    },
    {
      id: "m-3",
      name: "Chicken Malai Tikka",
      category: "Starters",
      price: 340,
      veg: false,
      available: true,
      shortDesc: "Creamy char-grilled chicken",
    },
    {
      id: "m-4",
      name: "Dal Makhani",
      category: "Main Course",
      price: 260,
      veg: true,
      available: true,
      shortDesc: "Slow-cooked 18 hrs black lentils",
    },
    {
      id: "m-5",
      name: "Paneer Butter Masala",
      category: "Main Course",
      price: 310,
      veg: true,
      available: true,
      shortDesc: "Rich tomato cashew gravy",
    },
    {
      id: "m-6",
      name: "Butter Chicken",
      category: "Main Course",
      price: 390,
      veg: false,
      available: true,
      shortDesc: "Classic smoky makhani curry",
    },
    {
      id: "m-7",
      name: "Veg Hakka Noodles",
      category: "Main Course",
      price: 220,
      veg: true,
      available: true,
      shortDesc: "Wok-tossed Indo-Chinese",
    },
    {
      id: "m-8",
      name: "Butter Garlic Naan",
      category: "Breads & Rice",
      price: 65,
      veg: true,
      available: true,
    },
    {
      id: "m-9",
      name: "Veg Dum Biryani",
      category: "Breads & Rice",
      price: 270,
      veg: true,
      available: true,
    },
    {
      id: "m-10",
      name: "Classic Cold Coffee",
      category: "Drinks & Desserts",
      price: 120,
      veg: true,
      available: true,
      isUpsell: true,
      shortDesc: "Best pairing!",
    },
    {
      id: "m-11",
      name: "Masala Chaas",
      category: "Drinks & Desserts",
      price: 75,
      veg: true,
      available: true,
      isUpsell: true,
      shortDesc: "Fresh spiced buttermilk",
    },
    {
      id: "m-12",
      name: "Hot Gulab Jamun (2 pcs)",
      category: "Drinks & Desserts",
      price: 99,
      veg: true,
      available: true,
      isUpsell: true,
      shortDesc: "Sweet finish",
    },
  ];

  const t2Cart: CartItem[] = [
    {
      key: cartKey("m-5", ["Jain"]),
      menuItemId: "m-5",
      name: "Paneer Butter Masala",
      price: 310,
      veg: true,
      qty: 1,
      tags: ["Jain"],
    },
    {
      key: cartKey("m-8", []),
      menuItemId: "m-8",
      name: "Butter Garlic Naan",
      price: 65,
      veg: true,
      qty: 3,
      tags: [],
    },
  ];

  const t5Cart: CartItem[] = [
    {
      key: cartKey("m-6", ["Less Spicy"]),
      menuItemId: "m-6",
      name: "Butter Chicken",
      price: 390,
      veg: false,
      qty: 1,
      tags: ["Less Spicy"],
    },
    {
      key: cartKey("m-10", []),
      menuItemId: "m-10",
      name: "Classic Cold Coffee",
      price: 120,
      veg: true,
      qty: 2,
      tags: [],
    },
  ];

  const tables = [
    { id: "T1", label: "Table 1", seats: 2, status: "Free" as const, cart: [] },
    { id: "T2", label: "Table 2", seats: 4, status: "Running" as const, cart: t2Cart },
    { id: "T3", label: "Table 3", seats: 4, status: "Free" as const, cart: [] },
    { id: "T4", label: "Table 4", seats: 6, status: "Free" as const, cart: [] },
    { id: "T5", label: "Table 5", seats: 4, status: "Ready" as const, cart: t5Cart },
    { id: "T6", label: "Table 6", seats: 2, status: "Free" as const, cart: [] },
    { id: "T7", label: "Rooftop 7", seats: 6, status: "Free" as const, cart: [] },
    { id: "T8", label: "Family 8", seats: 8, status: "Free" as const, cart: [] },
  ];

  const kots: KotTicket[] = [
    {
      id: "kot-1",
      kotNumber: "KOT-104",
      tableId: "T2",
      orderType: "Dine-In",
      source: "QR Menu",
      items: t2Cart,
      status: "New",
      createdAt: `${today}T13:10:00.000Z`,
      customerNote: "Please make strictly no onion, no garlic.",
    },
    {
      id: "kot-2",
      kotNumber: "KOT-103",
      tableId: "T5",
      orderType: "Dine-In",
      source: "POS",
      items: t5Cart,
      status: "Ready",
      createdAt: `${today}T12:55:00.000Z`,
    },
  ];

  const bills: RestaurantBill[] = [
    {
      id: "bill-101",
      billNumber: "SR-2026-101",
      tableId: "T4",
      orderType: "Dine-In",
      customerName: "Ankit Sharma",
      customerPhone: "9810112233",
      items: [
        { key: "m-1::", menuItemId: "m-1", name: "Paneer Tikka Platter", price: 280, veg: true, qty: 2, tags: [] },
        { key: "m-4::", menuItemId: "m-4", name: "Dal Makhani", price: 260, veg: true, qty: 1, tags: [] },
        { key: "m-8::", menuItemId: "m-8", name: "Butter Garlic Naan", price: 65, veg: true, qty: 4, tags: [] },
      ],
      subtotal: 1080,
      discountPercent: 0,
      discountAmount: 0,
      gstPercent: 5,
      gstAmount: 54,
      total: 1134,
      splitWays: 2,
      paymentMode: "UPI",
      createdAt: nowIso,
    },
    {
      id: "bill-102",
      billNumber: "SR-2026-102",
      tableId: "Takeaway",
      orderType: "Takeaway",
      customerName: "Pooja Meena",
      customerPhone: "9820223344",
      items: [
        { key: "m-9::", menuItemId: "m-9", name: "Veg Dum Biryani", price: 270, veg: true, qty: 2, tags: [] },
        { key: "m-11::", menuItemId: "m-11", name: "Masala Chaas", price: 75, veg: true, qty: 2, tags: [] },
      ],
      subtotal: 690,
      discountPercent: 0,
      discountAmount: 0,
      gstPercent: 5,
      gstAmount: 35,
      total: 725,
      splitWays: 1,
      paymentMode: "Cash",
      createdAt: `${today}T11:20:00.000Z`,
    },
    {
      id: "bill-103",
      billNumber: "SR-2026-103",
      tableId: "T1",
      orderType: "Direct Delivery",
      customerName: "Ramesh Jain (Apex Office)",
      customerPhone: "9830334455",
      items: [
        { key: "m-6::", menuItemId: "m-6", name: "Butter Chicken", price: 390, veg: false, qty: 2, tags: [] },
        { key: "m-8::", menuItemId: "m-8", name: "Butter Garlic Naan", price: 65, veg: true, qty: 4, tags: [] },
      ],
      subtotal: 1040,
      discountPercent: 18,
      discountAmount: 192,
      gstPercent: 5,
      gstAmount: 42,
      total: 890,
      splitWays: 1,
      paymentMode: "Credit / Udhaar",
      createdAt: `${today}T10:05:00.000Z`,
    },
  ];

  const waitlist: WaitlistEntry[] = [
    {
      id: "wl-1",
      guestName: "Rahul Kapoor Family",
      phone: "9876543210",
      partySize: 4,
      status: "Waiting",
      createdAt: `${today}T13:05:00.000Z`,
    },
    {
      id: "wl-2",
      guestName: "Neha & Friends",
      phone: "9812345678",
      partySize: 6,
      status: "Notified",
      createdAt: `${today}T12:48:00.000Z`,
    },
  ];

  const stock = [
    { id: "st-1", name: "Fresh Malai Paneer", unit: "kg", qty: 2, minQty: 5, costPerUnit: 360 },
    { id: "st-2", name: "Full-Cream Milk", unit: "L", qty: 4, minQty: 10, costPerUnit: 64 },
    { id: "st-3", name: "Chicken Boneless", unit: "kg", qty: 8, minQty: 4, costPerUnit: 310 },
    { id: "st-4", name: "Amul Butter", unit: "kg", qty: 5, minQty: 2, costPerUnit: 560 },
    { id: "st-5", name: "Basmati Rice", unit: "kg", qty: 18, minQty: 8, costPerUnit: 115 },
  ];

  const wastage: WastageEntry[] = [
    {
      id: "ws-1",
      itemName: "Makhani Gravy Batch",
      qtyText: "1.2 kg",
      lossAmount: 280,
      reason: "Slightly burnt during lunch rush",
      date: today,
    },
    {
      id: "ws-2",
      itemName: "Cold Coffee Milk",
      qtyText: "2 L",
      lossAmount: 128,
      reason: "Spilled near bar counter",
      date: today,
    },
  ];

  const pettyCash: PettyCashEntry[] = [
    { id: "pc-1", note: "Fresh coriander, mint & lemons (mandi)", amount: 350, date: today },
  ];

  const audits: AuditAlert[] = [
    {
      id: "aud-1",
      kind: "Discount",
      text: "18% manual discount (₹192) applied on bill SR-2026-103 for Ramesh Jain",
      at: `${today}T10:05:00.000Z`,
    },
  ];

  const customers = [
    {
      id: "dc-1",
      name: "Ankit Sharma",
      phone: "9810112233",
      visits: 7,
      totalSpend: 6840,
      udhaarBalance: 0,
      lastVisit: today,
    },
    {
      id: "dc-2",
      name: "Ramesh Jain (Apex Office)",
      phone: "9830334455",
      visits: 11,
      totalSpend: 14250,
      udhaarBalance: 890,
      lastVisit: today,
    },
    {
      id: "dc-3",
      name: "Pooja Meena",
      phone: "9820223344",
      visits: 4,
      totalSpend: 3120,
      udhaarBalance: 0,
      lastVisit: today,
    },
    {
      id: "dc-4",
      name: "Saurabh Verma",
      phone: "9899887766",
      visits: 3,
      totalSpend: 2450,
      udhaarBalance: 0,
      lastVisit: getIstDate(-4),
    },
  ];

  return {
    settings,
    menu,
    tables,
    kots,
    bills,
    waitlist,
    stock,
    wastage,
    pettyCash,
    audits,
    customers,
  };
}

export const DEFAULT_RESTAURANT_STATE: RestaurantAppState = buildDefaultRestaurantState();

interface RestaurantContextValue {
  rest: RestaurantAppState;
  restHydrated: boolean;
  addToTableCart: (tableId: string, item: MenuItem, tags?: DishTag[]) => void;
  updateTableCartQty: (tableId: string, key: string, delta: number) => void;
  clearTableCart: (tableId: string) => void;
  sendTableKot: (tableId: string, orderType: OrderType, note?: string) => KotTicket | null;
  shiftTable: (fromTableId: string, toTableId: string) => boolean;
  checkoutOrder: (params: {
    tableId: string;
    orderType: OrderType;
    customerName: string;
    customerPhone: string;
    discountPercent: number;
    splitWays: number;
    paymentMode: PaymentMode;
  }) => RestaurantBill | null;
  placeQrCustomerOrder: (params: {
    tableId: string;
    items: CartItem[];
    customerName: string;
    customerPhone: string;
    customerNote?: string;
  }) => KotTicket | null;
  advanceKotStatus: (kotId: string, status: KotStatus) => void;
  toggleMenuItemAvailability: (menuItemId: string) => void;
  addMenuItem: (item: Omit<MenuItem, "id">) => MenuItem;
  addWaitlist: (entry: Omit<WaitlistEntry, "id" | "status" | "createdAt">) => WaitlistEntry;
  updateWaitlistStatus: (id: string, status: WaitlistEntry["status"]) => void;
  settleUdhaar: (customerId: string) => void;
  logWastage: (entry: Omit<WastageEntry, "id" | "date">) => void;
  addPettyCash: (note: string, amount: number) => void;
  updateStockQty: (id: string, delta: number) => void;
  updateSettings: (patch: Partial<RestaurantSettings>) => void;
  resetRestaurantDemo: () => void;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export function RestaurantStoreProvider({ children }: { children: React.ReactNode }) {
  const { auth } = useAppStore();
  const [rest, setRest] = useState<RestaurantAppState>(DEFAULT_RESTAURANT_STATE);
  const [restHydrated, setRestHydrated] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RESTAURANT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<RestaurantAppState>;
        setRest((prev) => ({
          ...prev,
          ...parsed,
          settings: { ...prev.settings, ...(parsed.settings || {}) },
          menu: Array.isArray(parsed.menu) && parsed.menu.length > 0 ? parsed.menu : prev.menu,
          tables: Array.isArray(parsed.tables) && parsed.tables.length > 0 ? parsed.tables : prev.tables,
          kots: Array.isArray(parsed.kots) ? parsed.kots : prev.kots,
          bills: Array.isArray(parsed.bills) ? parsed.bills : prev.bills,
          waitlist: Array.isArray(parsed.waitlist) ? parsed.waitlist : prev.waitlist,
          stock: Array.isArray(parsed.stock) ? parsed.stock : prev.stock,
          wastage: Array.isArray(parsed.wastage) ? parsed.wastage : prev.wastage,
          pettyCash: Array.isArray(parsed.pettyCash) ? parsed.pettyCash : prev.pettyCash,
          audits: Array.isArray(parsed.audits) ? parsed.audits : prev.audits,
          customers: Array.isArray(parsed.customers) ? parsed.customers : prev.customers,
        }));
      }
    } catch {
      // keep defaults
    } finally {
      setRestHydrated(true);
    }
  }, []);

  // Optional Supabase load
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb || !auth.workspaceId || auth.cloudStatus !== "connected") return;
    sb.from("restaurant_workspaces")
      .select("data")
      .eq("workspace_id", auth.workspaceId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data?.data) {
          setRest((prev) => ({ ...prev, ...(data.data as Partial<RestaurantAppState>) }));
        }
      });
  }, [auth.workspaceId, auth.cloudStatus]);

  // Persist to localStorage + optional Supabase
  useEffect(() => {
    if (!restHydrated) return;
    try {
      window.localStorage.setItem(RESTAURANT_STORAGE_KEY, JSON.stringify(rest));
    } catch {
      // ignore quota
    }
    const sb = getSupabaseClient();
    if (sb && auth.workspaceId && auth.cloudStatus === "connected") {
      void sb
        .from("restaurant_workspaces")
        .upsert({
          workspace_id: auth.workspaceId,
          data: rest,
          updated_at: new Date().toISOString(),
        })
        .then(() => undefined);
    }
  }, [rest, restHydrated, auth.workspaceId, auth.cloudStatus]);

  // Cross-tab instant sync (so /menu/[table] hits POS & KDS live!)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === RESTAURANT_STORAGE_KEY && e.newValue) {
        try {
          setRest(JSON.parse(e.newValue) as RestaurantAppState);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addToTableCart = useCallback((tableId: string, item: MenuItem, tags: DishTag[] = []) => {
    const key = cartKey(item.id, tags);
    setRest((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id !== tableId) return t;
        const existing = t.cart.find((c) => c.key === key);
        const nextCart = existing
          ? t.cart.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c))
          : [
              ...t.cart,
              {
                key,
                menuItemId: item.id,
                name: item.name,
                price: item.price,
                veg: item.veg,
                qty: 1,
                tags: [...tags],
              },
            ];
        return {
          ...t,
          status: t.status === "Free" ? "Running" : t.status,
          cart: nextCart,
        };
      }),
    }));
  }, []);

  const updateTableCartQty = useCallback((tableId: string, key: string, delta: number) => {
    setRest((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id !== tableId) return t;
        const nextCart = t.cart
          .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
          .filter((c) => c.qty > 0);
        return {
          ...t,
          status: nextCart.length === 0 ? "Free" : t.status,
          cart: nextCart,
        };
      }),
    }));
  }, []);

  const clearTableCart = useCallback((tableId: string) => {
    setRest((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === tableId ? { ...t, cart: [], status: "Free" } : t
      ),
    }));
  }, []);

  const sendTableKot = useCallback(
    (tableId: string, orderType: OrderType, note?: string): KotTicket | null => {
      const table = rest.tables.find((t) => t.id === tableId);
      if (!table || table.cart.length === 0) return null;
      const ticket: KotTicket = {
        id: uid("kot"),
        kotNumber: `KOT-${105 + rest.kots.length}`,
        tableId: orderType === "Dine-In" ? tableId : orderType,
        orderType,
        source: "POS",
        items: table.cart.map((c) => ({ ...c })),
        status: "New",
        createdAt: new Date().toISOString(),
        customerNote: note?.trim() || undefined,
      };
      setRest((prev) => ({
        ...prev,
        kots: [ticket, ...prev.kots],
        tables: prev.tables.map((t) =>
          t.id === tableId ? { ...t, status: "Running" } : t
        ),
      }));
      return ticket;
    },
    [rest.tables, rest.kots.length]
  );

  const shiftTable = useCallback(
    (fromTableId: string, toTableId: string): boolean => {
      if (fromTableId === toTableId) return false;
      const src = rest.tables.find((t) => t.id === fromTableId);
      const dst = rest.tables.find((t) => t.id === toTableId);
      if (!src || !dst || src.cart.length === 0) return false;
      setRest((prev) => ({
        ...prev,
        tables: prev.tables.map((t) => {
          if (t.id === fromTableId) return { ...t, cart: [], status: "Free" };
          if (t.id === toTableId) {
            return {
              ...t,
              cart: [...t.cart, ...src.cart],
              status: src.status === "Ready" ? "Ready" : "Running",
            };
          }
          return t;
        }),
        kots: prev.kots.map((k) =>
          k.tableId === fromTableId && k.status !== "Served"
            ? { ...k, tableId: toTableId }
            : k
        ),
      }));
      return true;
    },
    [rest.tables]
  );

  const checkoutOrder = useCallback(
    (params: {
      tableId: string;
      orderType: OrderType;
      customerName: string;
      customerPhone: string;
      discountPercent: number;
      splitWays: number;
      paymentMode: PaymentMode;
    }): RestaurantBill | null => {
      const table = rest.tables.find((t) => t.id === params.tableId);
      if (!table || table.cart.length === 0) return null;
      const { subtotal, discountAmount, gstAmount, total } = calcCartTotals(
        table.cart,
        params.discountPercent,
        rest.settings.gstPercent
      );
      const billNum = `SR-2026-${101 + rest.bills.length}`;
      const nowIso = new Date().toISOString();
      const bill: RestaurantBill = {
        id: uid("bill"),
        billNumber: billNum,
        tableId: params.orderType === "Dine-In" ? params.tableId : params.orderType,
        orderType: params.orderType,
        customerName: params.customerName.trim() || "Walk-In Guest",
        customerPhone: params.customerPhone.trim(),
        items: table.cart.map((c) => ({ ...c })),
        subtotal,
        discountPercent: Math.max(0, Math.min(50, Number(params.discountPercent) || 0)),
        discountAmount,
        gstPercent: rest.settings.gstPercent,
        gstAmount,
        total,
        splitWays: Math.max(1, Math.min(8, Number(params.splitWays) || 1)),
        paymentMode: params.paymentMode,
        createdAt: nowIso,
      };

      const newAudits: AuditAlert[] = [];
      if (bill.discountPercent > 0) {
        newAudits.push({
          id: uid("aud"),
          kind: "Discount",
          text: `${bill.discountPercent}% discount (₹${discountAmount}) applied on bill ${billNum} for ${bill.customerName}`,
          at: nowIso,
        });
      }
      if (bill.paymentMode === "Credit / Udhaar") {
        newAudits.push({
          id: uid("aud"),
          kind: "Udhaar",
          text: `₹${total} added to Udhaar Khata on bill ${billNum} (${bill.customerName})`,
          at: nowIso,
        });
      }

      setRest((prev) => {
        const cleanPhone = bill.customerPhone.replace(/\D/g, "").slice(-10);
        const existingIdx = cleanPhone
          ? prev.customers.findIndex((c) => c.phone.replace(/\D/g, "").slice(-10) === cleanPhone)
          : -1;
        const nextCustomers = [...prev.customers];
        const today = getIstDate(0);
        if (existingIdx >= 0) {
          const c = nextCustomers[existingIdx];
          nextCustomers[existingIdx] = {
            ...c,
            name: bill.customerName !== "Walk-In Guest" ? bill.customerName : c.name,
            visits: c.visits + 1,
            totalSpend: c.totalSpend + total,
            udhaarBalance:
              bill.paymentMode === "Credit / Udhaar"
                ? c.udhaarBalance + total
                : c.udhaarBalance,
            lastVisit: today,
          };
        } else if (bill.customerPhone || bill.paymentMode === "Credit / Udhaar") {
          nextCustomers.unshift({
            id: uid("dc"),
            name: bill.customerName,
            phone: bill.customerPhone,
            visits: 1,
            totalSpend: total,
            udhaarBalance: bill.paymentMode === "Credit / Udhaar" ? total : 0,
            lastVisit: today,
          });
        }

        return {
          ...prev,
          bills: [bill, ...prev.bills],
          tables: prev.tables.map((t) =>
            t.id === params.tableId ? { ...t, cart: [], status: "Free" } : t
          ),
          kots: prev.kots.map((k) =>
            k.tableId === params.tableId && k.status !== "Served"
              ? { ...k, status: "Served" }
              : k
          ),
          audits: [...newAudits, ...prev.audits].slice(0, 30),
          customers: nextCustomers,
        };
      });

      return bill;
    },
    [rest.tables, rest.bills.length, rest.settings.gstPercent]
  );

  const placeQrCustomerOrder = useCallback(
    (params: {
      tableId: string;
      items: CartItem[];
      customerName: string;
      customerPhone: string;
      customerNote?: string;
    }): KotTicket | null => {
      if (params.items.length === 0) return null;
      const isDelivery = params.tableId.toLowerCase() === "delivery";
      const ticket: KotTicket = {
        id: uid("kot"),
        kotNumber: `KOT-${105 + rest.kots.length}`,
        tableId: isDelivery ? "Direct Delivery" : params.tableId.toUpperCase(),
        orderType: isDelivery ? "Direct Delivery" : "Dine-In",
        source: "QR Menu",
        items: params.items,
        status: "New",
        createdAt: new Date().toISOString(),
        customerNote: params.customerNote?.trim() || undefined,
      };
      setRest((prev) => ({
        ...prev,
        kots: [ticket, ...prev.kots],
        tables: isDelivery
          ? prev.tables
          : prev.tables.map((t) =>
              t.id.toUpperCase() === params.tableId.toUpperCase()
                ? {
                    ...t,
                    status: "Running",
                    cart: [...t.cart, ...params.items],
                  }
                : t
            ),
      }));
      return ticket;
    },
    [rest.kots.length]
  );

  const advanceKotStatus = useCallback((kotId: string, status: KotStatus) => {
    setRest((prev) => {
      const target = prev.kots.find((k) => k.id === kotId);
      return {
        ...prev,
        kots: prev.kots.map((k) => (k.id === kotId ? { ...k, status } : k)),
        tables:
          target && status === "Ready"
            ? prev.tables.map((t) =>
                t.id === target.tableId ? { ...t, status: "Ready" } : t
              )
            : prev.tables,
      };
    });
  }, []);

  const toggleMenuItemAvailability = useCallback((menuItemId: string) => {
    setRest((prev) => {
      const target = prev.menu.find((m) => m.id === menuItemId);
      if (!target) return prev;
      const nextAvail = !target.available;
      const audit: AuditAlert = {
        id: uid("aud"),
        kind: "Sold Out",
        text: `${target.name} marked ${nextAvail ? "Back In Stock" : "SOLD OUT"} on POS & QR Menu`,
        at: new Date().toISOString(),
      };
      return {
        ...prev,
        menu: prev.menu.map((m) =>
          m.id === menuItemId ? { ...m, available: nextAvail } : m
        ),
        audits: [audit, ...prev.audits].slice(0, 30),
      };
    });
  }, []);

  const addMenuItem = useCallback((item: Omit<MenuItem, "id">): MenuItem => {
    const created: MenuItem = { ...item, id: uid("m") };
    setRest((prev) => ({ ...prev, menu: [...prev.menu, created] }));
    return created;
  }, []);

  const addWaitlist = useCallback(
    (entry: Omit<WaitlistEntry, "id" | "status" | "createdAt">): WaitlistEntry => {
      const created: WaitlistEntry = {
        ...entry,
        id: uid("wl"),
        status: "Waiting",
        createdAt: new Date().toISOString(),
      };
      setRest((prev) => ({ ...prev, waitlist: [created, ...prev.waitlist] }));
      return created;
    },
    []
  );

  const updateWaitlistStatus = useCallback((id: string, status: WaitlistEntry["status"]) => {
    setRest((prev) => ({
      ...prev,
      waitlist: prev.waitlist.map((w) => (w.id === id ? { ...w, status } : w)),
    }));
  }, []);

  const settleUdhaar = useCallback((customerId: string) => {
    setRest((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId ? { ...c, udhaarBalance: 0 } : c
      ),
    }));
  }, []);

  const logWastage = useCallback((entry: Omit<WastageEntry, "id" | "date">) => {
    setRest((prev) => ({
      ...prev,
      wastage: [{ ...entry, id: uid("ws"), date: getIstDate(0) }, ...prev.wastage],
    }));
  }, []);

  const addPettyCash = useCallback((note: string, amount: number) => {
    setRest((prev) => ({
      ...prev,
      pettyCash: [
        { id: uid("pc"), note, amount, date: getIstDate(0) },
        ...prev.pettyCash,
      ],
    }));
  }, []);

  const updateStockQty = useCallback((id: string, delta: number) => {
    setRest((prev) => ({
      ...prev,
      stock: prev.stock.map((s) =>
        s.id === id ? { ...s, qty: Math.max(0, Math.round((s.qty + delta) * 10) / 10) } : s
      ),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<RestaurantSettings>) => {
    setRest((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const resetRestaurantDemo = useCallback(() => {
    setRest(buildDefaultRestaurantState());
    try {
      window.localStorage.removeItem(RESTAURANT_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <RestaurantContext.Provider
      value={{
        rest,
        restHydrated,
        addToTableCart,
        updateTableCartQty,
        clearTableCart,
        sendTableKot,
        shiftTable,
        checkoutOrder,
        placeQrCustomerOrder,
        advanceKotStatus,
        toggleMenuItemAvailability,
        addMenuItem,
        addWaitlist,
        updateWaitlistStatus,
        settleUdhaar,
        logWastage,
        addPettyCash,
        updateStockQty,
        updateSettings,
        resetRestaurantDemo,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurantStore(): RestaurantContextValue {
  const ctx = useContext(RestaurantContext);
  if (!ctx) throw new Error("useRestaurantStore must be used inside RestaurantStoreProvider");
  return ctx;
}
