"use client";

import Link from "next/link";
import { useAppStore } from "@/lib/store";

export function SiteFooter() {
  const { state } = useAppStore();
  const visibleProducts = state.products.filter((p) => p.status !== "hidden");

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white">
                {state.brand.brandName.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                {state.brand.brandName}
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-600">{state.brand.tagline}</p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">
                A software product of {state.brand.legalEntity}
              </p>
              <p className="mt-1">{state.brand.address}</p>
              <p className="mt-1">
                {state.brand.supportEmail} · {state.brand.supportPhone}
              </p>
            </div>
          </div>

          {/* Products */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Product Suite
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              {visibleProducts.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/${product.slug}`}
                    className="inline-flex items-center gap-2 transition hover:text-slate-900"
                  >
                    <span>{product.name}</span>
                    {product.status === "live" && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/app" className="hover:text-slate-900">
                  Live Sales CRM Demo
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-slate-900">
                  Pricing & Plans
                </Link>
              </li>
              <li>
                <Link href="/pricing.md" className="hover:text-slate-900">
                  Pricing as Markdown (AI)
                </Link>
              </li>
              <li>
                <Link href="/lead-form" className="hover:text-slate-900">
                  Public Lead Capture Form
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-slate-900">
                  MSME Growth Guides
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-slate-900">
                  Owner Super Admin Panel
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Razorpay Mandatory Policies */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Policies & Support
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/contact" className="hover:text-slate-900">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-slate-900">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-slate-900">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-slate-900">
                  Refund & Cancellation Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {state.brand.brandName} — Operated by{" "}
            <strong className="font-semibold text-slate-700">{state.brand.legalEntity}</strong>. All
            rights reserved.
          </p>
          <p>Built for growing Indian MSMEs · Unlimited Users · Zero Per-Seat Tax</p>
        </div>
      </div>
    </footer>
  );
}
