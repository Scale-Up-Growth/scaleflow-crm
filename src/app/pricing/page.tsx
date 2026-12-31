import type { Metadata } from "next";
import { PricingClient } from "@/components/PricingClient";
import { JsonLd } from "@/components/JsonLd";
import { DEFAULT_BRAND, DEFAULT_PLANS } from "@/lib/defaults";

export const metadata: Metadata = {
  title: `Pricing — Unlimited User Sales CRM & WhatsApp AI Plans India`,
  description:
    "Simple flat INR pricing for Indian MSMEs. Unlimited team users, Hinglish Voice-to-CRM, live trackable quotations, and GST invoices included. Starting at ₹14,999/year.",
  alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/pricing` },
};

export default function PricingPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${DEFAULT_BRAND.brandName} Sales CRM & WhatsApp AI`,
    offers: DEFAULT_PLANS.map((p) => ({
      "@type": "Offer",
      name: p.name,
      price: p.annualPrice,
      priceCurrency: "INR",
    })),
  };
  return (
    <>
      <JsonLd data={schema} />
      <PricingClient />
    </>
  );
}
