import type { Metadata } from "next";
import { PolicyShell } from "@/components/PolicyShell";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description: `Clear subscription refund and cancellation policy for ${DEFAULT_BRAND.brandName} (${DEFAULT_BRAND.legalEntity}).`,
  alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/refund-policy` },
};

export default function RefundPolicyPage() {
  return (
    <PolicyShell
      title="Refund & Cancellation Policy"
      sections={[
        {
          heading: "1. Free Evaluation Before Purchase",
          body: "{BRAND} provides an instant interactive live demo workspace so every customer can thoroughly evaluate the software before purchasing any paid subscription.",
        },
        {
          heading: "2. Subscription Cancellation",
          body: "You may cancel recurring monthly or annual renewals at any time before the next billing cycle by emailing {EMAIL} or messaging our support team. Your workspace remains active until the end of the already-paid period.",
        },
        {
          heading: "3. Refund Eligibility (7-Day Window)",
          body: "For first-time paid subscriptions, if a verified technical issue prevents core functionality and cannot be resolved by our team, you may request a full refund within 7 calendar days of purchase. Approved refunds are processed back to the original payment method within 5–7 business days.",
        },
        {
          heading: "4. Non-Refundable Items",
          body: "Meta WhatsApp API message credits, custom onboarding/setup fees, and renewal cycles after the 7-day window are non-refundable. Contact {EMAIL} or {PHONE} for billing help under {LEGAL}.",
        },
      ]}
    />
  );
}
