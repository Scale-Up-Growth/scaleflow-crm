import type { Metadata } from "next";
import { PolicyShell } from "@/components/PolicyShell";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy and Indian IT Act 2000 data protection practices for ${DEFAULT_BRAND.brandName}.`,
  alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/privacy` },
};

export default function PrivacyPage() {
  return (
    <PolicyShell
      title="Privacy Policy"
      sections={[
        {
          heading: "1. Data Ownership & Commitment",
          body: "{BRAND} (operated by {LEGAL}) does not sell, rent, or trade your customer leads, contacts, or business data to advertisers or third parties.",
        },
        {
          heading: "2. Information We Collect",
          body: "We collect business account details (name, email, phone, GSTIN, city) and operational data you voluntarily add into the CRM, forms, or quotations to deliver core software functionality.",
        },
        {
          heading: "3. Security & Indian IT Act Compliance",
          body: "We follow reasonable security practices and procedures aligned with the Information Technology Act, 2000 and applicable Indian data protection rules, using encrypted HTTPS transport and role-based access controls.",
        },
        {
          heading: "4. Data Deletion & Export",
          body: "You may export your leads as CSV or request full deletion of your workspace data at any time by writing to {EMAIL}.",
        },
      ]}
    />
  );
}
