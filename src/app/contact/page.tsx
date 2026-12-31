import type { Metadata } from "next";
import { ContactClient } from "@/components/ContactClient";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: `Contact Us — Sales, Demo & Support`,
  description: `Contact ${DEFAULT_BRAND.brandName} (${DEFAULT_BRAND.legalEntity}) for product demos, onboarding, and customer support across India.`,
  alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/contact` },
};

export default function ContactPage() {
  return <ContactClient />;
}
