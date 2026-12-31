import type { Metadata } from "next";
import { QuotePublicClient } from "@/components/crm/QuotePublicClient";

export const metadata: Metadata = {
  title: "Live GST Quotation",
  robots: { index: false, follow: false },
};

export default async function QuotePublicPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <QuotePublicClient id={id} />;
}
