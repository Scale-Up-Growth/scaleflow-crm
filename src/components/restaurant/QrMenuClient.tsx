"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Minus, Plus, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { cartKey, useRestaurantStore } from "@/lib/restaurant-store";
import type { CartItem, DishTag, MenuItem } from "@/lib/restaurant-types";

const TAGS: DishTag[] = ["Jain", "Less Spicy", "Extra Spicy", "Half Plate"];

export function QrMenuClient({ tableId }: { tableId: string }) {
  const { rest, placeQrCustomerOrder } = useRestaurantStore();
  const isDelivery = tableId.toLowerCase() === "delivery";
  const [vegOnly, setVegOnly] = useState(false);
  const [selectedTags, setSelectedTags] = useState<DishTag[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [sentKot, setSentKot] = useState<string | null>(null);

  const items = rest.menu.filter((m) => (!vegOnly ? true : m.veg));
  const upsells = rest.menu.filter((m) => m.isUpsell && m.available);

  const addDish = (item: MenuItem) => {
    if (!item.available) return;
    const key = cartKey(item.id, selectedTags);
    setCart((prev) => {
      const found = prev.find((c) => c.key === key);
      if (found) return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          veg: item.veg,
          qty: 1,
          tags: [...selectedTags],
        },
      ];
    });
    setSelectedTags([]);
  };

  const changeQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev.map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c)).filter((c) => c.qty > 0)
    );
  };

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const totalCount = cart.reduce((s, c) => s + c.qty, 0);

  if (sentKot) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <CheckCircle2 className="h-14 w-14 text-emerald-400" />
        <h1 className="mt-4 text-2xl font-extrabold">Order Sent to Kitchen!</h1>
        <p className="mt-2 text-sm text-slate-300">
          Your order <strong>{sentKot}</strong> for{" "}
          <strong>{isDelivery ? "Direct Delivery" : tableId.toUpperCase()}</strong> is now live on the Kitchen Display.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setSentKot(null)}
            className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            Order More Items
          </button>
          <Link
            href="/restaurant-app"
            className="brand-bg rounded-xl px-5 py-2.5 text-sm font-bold text-white"
          >
            View on Kitchen (KDS)
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-36 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl text-white">
              <UtensilsCrossed className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-extrabold">{rest.settings.outletName}</p>
              <p className="text-[11px] font-bold text-emerald-700">
                {isDelivery ? "0% Commission Direct Order" : `Table ${tableId.toUpperCase()} · Scan & Order`}
              </p>
            </div>
          </div>
          <button
            onClick={() => setVegOnly((v) => !v)}
            className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
              vegOnly ? "border-emerald-500 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600"
            }`}
          >
            🟢 Veg Only
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 py-4">
        {/* Customization tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase text-slate-500">Pref:</span>
          {TAGS.map((t) => (
            <button
              key={t}
              onClick={() =>
                setSelectedTags((prev) =>
                  prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
                )
              }
              className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                selectedTags.includes(t)
                  ? "border-amber-500 bg-amber-500 text-white"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {selectedTags.includes(t) ? "✓ " : "+ "}{t}
            </button>
          ))}
        </div>

        {/* Menu List */}
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-3.5 ${
                !item.available ? "opacity-60" : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-sm ${
                      item.veg ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  <p className="text-sm font-extrabold">{item.name}</p>
                </div>
                {item.shortDesc && (
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.shortDesc}</p>
                )}
                <p className="mt-1 text-sm font-extrabold text-indigo-600">₹{item.price}</p>
              </div>
              {item.available ? (
                <button
                  onClick={() => addDish(item)}
                  className="brand-bg rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  + Add
                </button>
              ) : (
                <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-[10px] font-bold text-rose-700">
                  Sold Out
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Smart Upsells */}
        {upsells.length > 0 && cart.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
            <p className="text-[11px] font-bold text-amber-900">Pair it with:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {upsells.map((u) => (
                <button
                  key={u.id}
                  onClick={() => addDish(u)}
                  className="rounded-xl bg-white px-3 py-1.5 text-[11px] font-bold shadow-sm"
                >
                  + {u.name} (₹{u.price})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Order Note & Guest Details */}
        {cart.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
            <p className="font-extrabold">Your Order ({totalCount})</p>
            {cart.map((c) => (
              <div key={c.key} className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold">
                    {c.name} {c.tags.length > 0 ? `(${c.tags.join(", ")})` : ""}
                  </p>
                  <p className="text-[10px] text-slate-500">₹{c.price} × {c.qty}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => changeQty(c.key, -1)} className="rounded border p-1">
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="font-extrabold">{c.qty}</span>
                  <button onClick={() => changeQty(c.key, 1)} className="rounded border p-1">
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name (opt)" className="rounded-xl border border-slate-200 px-3 py-2" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp (opt)" className="rounded-xl border border-slate-200 px-3 py-2" />
            </div>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Kitchen note (e.g. no onion-garlic)..." className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          </div>
        )}
      </main>

      {/* Sticky Bottom Checkout Bar */}
      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 shadow-2xl">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold text-slate-500">
                <ShoppingBag className="mr-1 inline h-3.5 w-3.5" /> {totalCount} item(s)
              </p>
              <p className="text-lg font-extrabold">₹{subtotal.toLocaleString("en-IN")}</p>
            </div>
            <button
              onClick={() => {
                const kot = placeQrCustomerOrder({
                  tableId,
                  items: cart,
                  customerName: name,
                  customerPhone: phone,
                  customerNote: note,
                });
                if (kot) {
                  setSentKot(kot.kotNumber);
                  setCart([]);
                }
              }}
              className="brand-bg rounded-xl px-5 py-3 text-sm font-extrabold text-white"
            >
              Send Order to Kitchen →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
