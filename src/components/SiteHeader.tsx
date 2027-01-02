"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, ShieldCheck, Sparkles, X } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { PRODUCT_CATEGORIES } from "@/lib/defaults";
import { ProductIcon } from "./ProductIcon";

export function SiteHeader() {
  const { state, auth } = useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const visibleProducts = state.products.filter((p) => p.status !== "hidden");

  return (
    <header className="sticky top-0 z-40 w-full">
      {state.brand.announcementEnabled && (
        <div className="bg-slate-950 px-4 py-2 text-center text-xs font-medium text-slate-100">
          <span className="inline-flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">
              <Sparkles className="h-3 w-3" /> Launch
            </span>
            <span>{state.brand.announcementText}</span>
            <Link
              href={state.brand.announcementHref || "/pricing"}
              className="font-semibold text-emerald-400 underline underline-offset-4 hover:text-emerald-300"
            >
              {state.brand.announcementCta} →
            </Link>
          </span>
        </div>
      )}

      <div className="border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white shadow-sm">
              {state.brand.brandName.slice(0, 1).toUpperCase()}
            </span>
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-slate-900">
                {state.brand.brandName}
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-500">
                AI Business Suite
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            <div
              className="relative"
              onMouseEnter={() => setMenuOpen(true)}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Products <ChevronDown className="h-4 w-4 opacity-70" />
              </button>

              {menuOpen && (
                <div className="absolute left-1/2 top-full w-[940px] -translate-x-1/2 pt-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-900/10">
                    <div className="grid grid-cols-4 gap-4">
                      {PRODUCT_CATEGORIES.map((cat) => {
                        const catProducts = visibleProducts.filter((p) =>
                          cat.productIds.includes(p.id)
                        );
                        if (catProducts.length === 0) return null;
                        return (
                          <div key={cat.id} className="space-y-1.5">
                            <p className="px-2 text-[10px] font-extrabold uppercase tracking-widest text-indigo-600">
                              {cat.label}
                            </p>
                            {catProducts.map((product) => (
                              <Link
                                key={product.id}
                                href={`/${product.slug}`}
                                onClick={() => setMenuOpen(false)}
                                className="group flex items-start gap-2.5 rounded-xl p-2 transition hover:bg-slate-50"
                              >
                                <span className="brand-soft-bg brand-text flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition group-hover:scale-105">
                                  <ProductIcon icon={product.icon} className="h-4 w-4" />
                                </span>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="text-xs font-bold text-slate-900">
                                      {product.shortTitle}
                                    </span>
                                    <span
                                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                        product.status === "live"
                                          ? "bg-emerald-50 text-emerald-700"
                                          : "bg-amber-50 text-amber-700"
                                      }`}
                                    >
                                      {product.status === "live" ? "Live" : "Soon"}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">
                                    {product.tagline}
                                  </p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/blueprint"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
            >
              AI Blueprint
            </Link>
            <Link
              href="/pricing"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Pricing
            </Link>
            <Link
              href="/blog"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Guides
            </Link>
            <Link
              href="/contact"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Contact
            </Link>
          </nav>

          {/* Right Action Controls */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {auth.user ? (
              <Link
                href="/dashboard"
                className="max-w-[160px] truncate rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                {auth.user.email}
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Sign In
              </Link>
            )}
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
              Admin
            </Link>
            <Link
              href={auth.user ? "/dashboard" : "/signup"}
              className="brand-bg inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition"
            >
              {auth.user ? "My Dashboard" : "Start Free Trial"}
            </Link>
          </div>

          {/* Mobile Trigger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <div className="space-y-3">
              {PRODUCT_CATEGORIES.map((cat) => {
                const catProducts = visibleProducts.filter((p) =>
                  cat.productIds.includes(p.id)
                );
                if (catProducts.length === 0) return null;
                return (
                  <div key={cat.id} className="space-y-1">
                    <p className="px-3 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                      {cat.label}
                    </p>
                    {catProducts.map((product) => (
                      <Link
                        key={product.id}
                        href={`/${product.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                      >
                        <span>{product.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            product.status === "live"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {product.status === "live" ? "Live" : "Early Access"}
                        </span>
                      </Link>
                    ))}
                  </div>
                );
              })}
              <div className="my-2 border-t border-slate-100" />
              <Link
                href="/blueprint"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg bg-indigo-50 px-3 py-2 text-sm font-bold text-indigo-700"
              >
                Free AI Business Blueprint
              </Link>
              <Link
                href="/pricing"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Pricing
              </Link>
              <Link
                href="/blog"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Guides & Blog
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Contact Us
              </Link>
              <div className="grid grid-cols-2 gap-2 pt-3">
                <Link
                  href={auth.user ? "/admin" : "/login"}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  {auth.user ? "Owner Admin" : "Sign In"}
                </Link>
                <Link
                  href={auth.user ? "/dashboard" : "/signup"}
                  onClick={() => setMobileOpen(false)}
                  className="brand-bg rounded-xl px-3 py-2.5 text-center text-sm font-semibold text-white"
                >
                  {auth.user ? "My Dashboard" : "Start Free Trial"}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
