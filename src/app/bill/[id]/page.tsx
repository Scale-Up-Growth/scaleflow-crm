import type { Metadata } from "next";
import { BillReceiptClient } from "@/components/restaurant/BillReceiptClient";

export const metadata: Metadata = {
  title: "Digital GST Bill & Dynamic UPI QR",
  robots: { index: false, follow: false },
};

export default async function BillReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BillReceiptClient id={id} />;
}
