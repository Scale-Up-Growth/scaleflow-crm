"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  PlayCircle,
  Sparkles,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import {
  getProductRoute,
  parseEmbedVideoUrl,
  PRODUCT_GUIDES,
} from "@/lib/product-guides";

interface ProductGuideModalProps {
  productId: string | null;
  onClose: () => void;
}

export function ProductGuideModal({ productId, onClose }: ProductGuideModalProps) {
  const { state } = useAppStore();
  const [activeStep, setActiveStep] = useState(0);

  if (!productId) return null;
  const guide = PRODUCT_GUIDES[productId] || PRODUCT_GUIDES["sales-crm"];
  const product = state.products.find((p) => p.id === productId);
  const rawVideoUrl = state.brand.tutorialVideos?.[productId] || "";
  const embed = parseEmbedVideoUrl(rawVideoUrl);
  const currentStep = guide.steps[activeStep] || guide.steps[0];
  const launchHref = getProductRoute(productId);
  const liveUpdates = (state.brand.productUpdates || []).filter(
    (u) => u.productId === productId
  );

  const openAiHelp = () => {
    const prompt = `Guide me step-by-step on how to use ${product?.name || guide.title}`;
    onClose();
    window.dispatchEvent(new CustomEvent("scaleflow:open-ai-chat", { detail: { prompt } }));
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
              <PlayCircle className="h-3 w-3" /> {guide.durationLabel}
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-slate-950 sm:text-xl">
              {guide.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{guide.summary}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {/* Video Player if configured in Owner Admin */}
          {embed ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-inner">
              <div className="relative aspect-video w-full">
                {embed.kind === "iframe" ? (
                  <iframe
                    src={embed.src}
                    title={guide.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video src={embed.src} controls className="h-full w-full object-contain" />
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-emerald-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  Interactive Step-by-Step Walkthrough (No Call Needed)
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-500 shadow-sm">
                  5 Quick Steps
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600">
                Video tutorial link Admin Panel se add hote hi yahan automatic play hoga — tab tak niche clickable 5-step visual guide follow karo!
              </p>
            </div>
          )}

          {/* Step Tabs */}
          <div className="grid grid-cols-5 gap-1.5">
            {guide.steps.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`rounded-xl border px-2 py-2 text-center text-[11px] font-bold transition ${
                  activeStep === idx
                    ? "brand-bg border-transparent text-white shadow-sm"
                    : idx < activeStep
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                Step {idx + 1}
              </button>
            ))}
          </div>

          {/* Active Step Card */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-start gap-3">
              <span className="brand-bg flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white">
                {activeStep + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-slate-950">{currentStep.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {currentStep.action}
                </p>
                <div className="mt-3 inline-flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{currentStep.tip}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => setActiveStep((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                ← Previous
              </button>
              <button
                type="button"
                disabled={activeStep === guide.steps.length - 1}
                onClick={() => setActiveStep((i) => Math.min(guide.steps.length - 1, i + 1))}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Next Step →
              </button>
            </div>
          </div>

          {/* Hinglish Pro Tip */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            {guide.proTipHinglish}
          </div>

          {/* Live Synced Product Updates from Owner Admin */}
          {liveUpdates.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                ✨ Latest Improvements in This Software
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-800">
                {liveUpdates.slice(0, 4).map((u) => (
                  <li key={u.id}>
                    <strong className="text-emerald-950">{u.title}:</strong> {u.detail}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={openAiHelp}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Bot className="h-4 w-4" /> Ask AI Coach About This App
            </button>
            <Link
              href={launchHref}
              onClick={onClose}
              className="brand-bg inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/20"
            >
              Launch Workspace <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
