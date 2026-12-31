import { Suspense } from "react";
import type { Metadata } from "next";
import { LeadFormClient } from "@/components/crm/LeadFormClient";

export const metadata: Metadata = {
  title: "Quick Enquiry Form",
  description: "Smart lead capture form connected straight to the Sales CRM pipeline.",
};

export default function LeadFormPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <LeadFormClient />
    </Suspense>
  );
}
