import type { Metadata } from "next";
import { QrMenuClient } from "@/components/restaurant/QrMenuClient";

export const metadata: Metadata = {
  title: "Digital QR Menu — Scan & Order",
  robots: { index: false, follow: false },
};

export default async function QrMenuPage({
  params,
}: {
  params: Promise<{ table: string }>;
}) {
  const { table } = await params;
  return <QrMenuClient tableId={table} />;
}
