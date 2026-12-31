import type { Metadata } from "next";
import { HomeClient } from "@/components/HomeClient";
import { JsonLd } from "@/components/JsonLd";
import { DEFAULT_BRAND, DEFAULT_PLANS } from "@/lib/defaults";

export const metadata: Metadata = {
  title: `${DEFAULT_BRAND.brandName} — AI Sales CRM, WhatsApp Auto Follow-up & Business Suite India`,
  description:
    "Unlimited-user Sales CRM with Hinglish Voice-to-CRM, live trackable GST quotations, WhatsApp auto follow-ups, plus upcoming QR Check-In, HRM, Restaurant & Hotel software for Indian MSMEs.",
  alternates: { canonical: DEFAULT_BRAND.siteUrl },
  openGraph: {
    title: `${DEFAULT_BRAND.brandName} — AI Business Software Suite for Indian MSMEs`,
    description:
      "Stop paying per-user CRM taxes. Try our live Sales CRM with Voice AI, WhatsApp follow-ups & trackable quotations.",
    url: DEFAULT_BRAND.siteUrl,
  },
};

export default function HomePage() {
  const starterPrice = DEFAULT_PLANS[0].annualPrice;
  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: DEFAULT_BRAND.brandName,
      legalName: DEFAULT_BRAND.legalEntity,
      url: DEFAULT_BRAND.siteUrl,
      contactPoint: {
        "@type": "ContactPoint",
        telephone: DEFAULT_BRAND.supportPhone,
        email: DEFAULT_BRAND.supportEmail,
        contactType: "customer support",
        areaServed: "IN",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: `${DEFAULT_BRAND.brandName} Sales CRM & WhatsApp AI`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Android, iOS",
      offers: {
        "@type": "Offer",
        price: starterPrice,
        priceCurrency: "INR",
      },
    },
  ];

  return (
    <>
      <JsonLd data={schemas} />
      <HomeClient />
    </>
  );
}
