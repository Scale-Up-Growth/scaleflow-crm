import { Suspense } from "react";
import type { Metadata } from "next";
import { HotelCheckinClient } from "@/components/qr/HotelCheckinClient";

export const metadata: Metadata = {
  title: "Hotel QR Check-In & Room Service",
  robots: { index: false, follow: false },
};

export default async function HotelCheckinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <HotelCheckinClient code={code} />
    </Suspense>
  );
}
