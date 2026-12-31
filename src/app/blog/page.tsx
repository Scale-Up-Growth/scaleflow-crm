import type { Metadata } from "next";
import { BlogListClient } from "@/components/BlogListClient";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Blog & MSME Growth Guides — CRM, WhatsApp & AI Automation",
  description:
    "Practical guides on IndiaMART lead automation, WhatsApp follow-ups, trackable quotations, and unlimited-user CRMs for Indian small businesses.",
  alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/blog` },
};

export default function BlogPage() {
  return <BlogListClient />;
}
