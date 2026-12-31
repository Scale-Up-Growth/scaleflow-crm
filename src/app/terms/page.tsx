import type { Metadata } from "next";
import { PolicyShell } from "@/components/PolicyShell";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `Terms of service for ${DEFAULT_BRAND.brandName}, operated by ${DEFAULT_BRAND.legalEntity}.`,
  alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/terms` },
};

export default function TermsPage() {
  return (
    <PolicyShell
      title="Terms & Conditions"
      sections={[
        {
          heading: "1. Agreement to Terms",
          body: "These Terms govern your use of {BRAND} software products, websites, and services owned and operated by {LEGAL} ('Company', 'we', 'us'). By creating an account or purchasing a subscription, you agree to these Terms.",
        },
        {
          heading: "2. Subscriptions & GST Billing",
          body: "Software subscriptions are billed monthly or annually in INR as displayed on our Pricing page. Applicable Goods & Services Tax (18% GST) is added on invoices issued under {LEGAL}.",
        },
        {
          heading: "3. Third-Party Services (WhatsApp / AI)",
          body: "Official Meta WhatsApp Business API messaging fees, telecom charges, and payment gateway transaction fees are billed at actuals by respective third-party providers unless explicitly included in a plan.",
        },
        {
          heading: "4. Acceptable Use & Account Security",
          body: "You are responsible for maintaining confidentiality of login credentials and ensuring compliance with applicable Indian laws, including anti-spam guidelines for WhatsApp messaging.",
        },
        {
          heading: "5. Support & Governing Law",
          body: "These Terms are governed by the laws of India. For questions or disputes, email us at {EMAIL} or call {PHONE}.",
        },
      ]}
    />
  );
}
