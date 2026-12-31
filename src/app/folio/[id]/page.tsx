import type { Metadata } from "next";
import { HotelFolioClient } from "@/components/hotel/HotelFolioClient";

export const metadata: Metadata = {
  title: "Hotel GST Folio, UPI QR & Review Shield",
  robots: { index: false, follow: false },
};

export default async function HotelFolioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <HotelFolioClient id={id} />;
}
