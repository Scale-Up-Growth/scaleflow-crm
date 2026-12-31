"use client";

import { useAppStore } from "@/lib/store";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function PolicyShell({
  title,
  updated = "December 2026",
  sections,
}: {
  title: string;
  updated?: string;
  sections: { heading: string; body: string }[];
}) {
  const { state } = useAppStore();
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="brand-text text-xs font-bold uppercase tracking-widest">
          Legal · {state.brand.legalEntity}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-xs text-slate-500">Last updated: {updated}</p>

        <div className="mt-10 space-y-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-lg font-bold text-slate-900">{s.heading}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {s.body
                  .replaceAll("{BRAND}", state.brand.brandName)
                  .replaceAll("{LEGAL}", state.brand.legalEntity)
                  .replaceAll("{EMAIL}", state.brand.supportEmail)
                  .replaceAll("{PHONE}", state.brand.supportPhone)}
              </p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
