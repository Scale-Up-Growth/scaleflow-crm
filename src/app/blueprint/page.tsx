import type { Metadata } from "next";
import { BlueprintClient } from "@/components/blueprint/BlueprintClient";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: `Free AI Business Blueprint & Automation Finder`,
  description: `Take our 60-second AI Business Blueprint diagnostic to get an honest AI vs Telecaller sales verdict, Before/After automation flowchart, ROI leakage math, and custom software stack from ${DEFAULT_BRAND.brandName}.`,
  alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/blueprint` },
};

export default function BlueprintPage() {
  return <BlueprintClient />;
}
