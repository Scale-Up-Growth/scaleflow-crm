"use client";

import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function BlogListClient() {
  const { state } = useAppStore();
  const posts = state.blogPosts.filter((p) => p.published);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-900">
      <SiteHeader />
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="brand-text text-xs font-bold uppercase tracking-widest">
            MSME Growth Guides
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-950">
            Practical Playbooks for Sales & Automation
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Step-by-step guides on IndiaMART automation, WhatsApp follow-ups, GST quotations, and
            choosing the right CRM for Indian teams.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="brand-soft-bg brand-text rounded-full px-2.5 py-0.5 font-semibold">
                  {post.category}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {post.readTime}
                </span>
              </div>
              <h2 className="mt-4 text-lg font-bold leading-snug text-slate-950 group-hover:text-indigo-700">
                {post.title}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{post.excerpt}</p>
              <span className="brand-text mt-5 inline-flex items-center gap-1 text-sm font-semibold">
                Read guide <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
