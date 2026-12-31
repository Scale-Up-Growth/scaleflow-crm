"use client";

import { useState } from "react";
import { CheckCircle2, ExternalLink, Star } from "lucide-react";
import { useQrStore } from "@/lib/qr-store";

export function ReviewShieldClient() {
  const { qr, recordPositiveReview, submitPrivateFeedback } = useQrStore();
  const [rating, setRating] = useState(0);
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSelectRating = (stars: number) => {
    setRating(stars);
    if (stars >= 4) {
      recordPositiveReview();
    }
  };

  return (
    <div className="grid-backdrop flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-2xl">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <Star className="h-6 w-6 fill-amber-500" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-950">
          {qr.reviewConfig.businessName}
        </h1>
        <p className="mt-1 text-sm text-slate-600">How was your experience with us today?</p>

        <div className="mt-6 flex items-center justify-center gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => {
                setSubmitted(false);
                handleSelectRating(n);
              }}
              className="p-1 transition hover:scale-110"
              aria-label={`Rate ${n} stars`}
            >
              <Star
                className={`h-10 w-10 ${
                  n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                }`}
              />
            </button>
          ))}
        </div>

        {rating >= 4 && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-base font-extrabold text-emerald-900">
              Thank you so much for the {rating}★ love!
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              It takes just 10 seconds to share this on Google and help others discover us.
            </p>
            <a
              href={qr.reviewConfig.googleReviewUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-lg hover:bg-emerald-700"
            >
              Post on Google Reviews <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}

        {rating > 0 && rating <= 3 && !submitted && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitPrivateFeedback({
                rating,
                guestName: guestName.trim() || "Guest",
                phone: phone.trim(),
                comment: comment.trim(),
              });
              setSubmitted(true);
            }}
            className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left text-sm"
          >
            <p className="text-xs font-bold text-slate-800">
              We&apos;re sorry we fell short. Send this straight to the Owner so we can fix it immediately:
            </p>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your Name"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (optional, for manager call)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
            />
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What went wrong? Your feedback stays private..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
            />
            <button type="submit" className="brand-bg w-full rounded-xl py-2.5 font-bold text-white">
              Send Privately to Owner
            </button>
          </form>
        )}

        {submitted && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="mt-2 text-sm font-bold text-emerald-900">
              Thank you — your feedback went directly to our Owner. We&apos;ll make it right!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
