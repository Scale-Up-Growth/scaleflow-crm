"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Cloud, Lock, Mail } from "lucide-react";
import { useAppStore } from "@/lib/store";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { state, signIn, signUp } = useAppStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/app";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmedMsg, setConfirmedMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setConfirmedMsg("");
    setBusy(true);

    if (mode === "login") {
      const res = await signIn(email, password);
      setBusy(false);
      if (!res.ok) {
        setError(res.error || "Sign in failed.");
        return;
      }
      router.push(nextPath);
      return;
    }

    const res = await signUp({ email, password, name, businessName, phone });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Could not create account.");
      return;
    }
    if (res.needsEmailConfirm) {
      setConfirmedMsg(
        "Verification link sent to your email! Confirm it and then sign in to launch your cloud CRM."
      );
      return;
    }
    router.push(nextPath);
  };

  return (
    <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl sm:p-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="brand-bg flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white">
            {state.brand.brandName.slice(0, 1).toUpperCase()}
          </span>
          <span className="text-lg font-extrabold tracking-tight text-slate-950">
            {state.brand.brandName}
          </span>
        </Link>

        <h1 className="mt-6 text-2xl font-extrabold text-slate-950">
          {mode === "login" ? "Sign in to your workspace" : "Create your free cloud CRM"}
        </h1>
        <p className="mt-1.5 text-xs text-slate-500">
          {mode === "login"
            ? "Access your live cloud leads, WhatsApp follow-ups & trackable quotations."
            : "Unlimited users included. Your data is isolated & synced safely on Supabase cloud."}
        </p>

        {confirmedMsg ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
            <p className="mt-2 text-sm font-semibold text-emerald-900">{confirmedMsg}</p>
            <Link
              href="/login"
              className="brand-bg mt-4 inline-flex items-center gap-1 rounded-xl px-5 py-2.5 text-xs font-semibold text-white"
            >
              Go to Sign In <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
            {mode === "signup" && (
              <>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Full Name *"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Business Name *"
                    className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="WhatsApp (+91)"
                    className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </>
            )}

            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work Email *"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "Create Password (min 6 chars) *" : "Password *"}
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="brand-bg w-full rounded-xl py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition disabled:opacity-60"
            >
              {busy
                ? "Please wait..."
                : mode === "login"
                ? "Sign In to Workspace"
                : "Create Free Account"}
            </button>
          </form>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
          {mode === "login" ? (
            <Link href="/signup" className="brand-text font-semibold hover:underline">
              New here? Create free account
            </Link>
          ) : (
            <Link href="/login" className="brand-text font-semibold hover:underline">
              Already have an account? Sign in
            </Link>
          )}
          <Link href="/app" className="font-semibold text-slate-500 hover:text-slate-900">
            Try Demo →
          </Link>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <Cloud className="h-3.5 w-3.5" /> Secured by Supabase Cloud Auth
        </p>
      </div>
    </div>
  );
}
