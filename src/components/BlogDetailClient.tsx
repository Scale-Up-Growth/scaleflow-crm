"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Clock } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function BlogDetailClient({ slug }: { slug: string }) {
  const { state } = useAppStore();
  const post = state.blogPosts.find((p) => p.slug === slug);

  if (!post) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
        <SiteHeader />
        <div className="mx-auto max-w-2xl px-4 py-24 text-center">
          <h1 className="text-2xl font-bold">Article not found</h1>
          <Link href="/blog" className="brand-text mt-4 inline-block font-semibold underline">
            ← Back to all guides
          </Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
      <SiteHeader />
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> All Guides
        </Link>
        <div className="mt-6 flex items-center gap-3 text-xs text-slate-500">
          <span className="brand-soft-bg brand-text rounded-full px-2.5 py-0.5 font-semibold">
            {post.category}
          </span>
          <span>{post.publishedAt}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {post.readTime}
          </span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">
          {post.title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-slate-600">{post.excerpt}</p>

        <div className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-base leading-relaxed text-slate-700 sm:p-10">
          {post.content.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        <div className="mt-10 rounded-2xl bg-slate-950 p-6 text-center text-white sm:p-8">
          <h2 className="text-xl font-bold">Want to try this workflow live?</h2>
          <p className="mt-2 text-sm text-slate-300">
            Test {state.brand.brandName} Sales CRM with Hinglish Voice-to-CRM & trackable quotations — no signup required.
          </p>
          <Link
            href="/app"
            className="brand-bg mt-5 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white"
          >
            Launch Live CRM <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </article>
      <SiteFooter />
    </div>
  );
}
