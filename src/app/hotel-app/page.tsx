import type { Metadata } from "next";
import { HotelWorkspace } from "@/components/hotel/HotelWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Live Hotel Management Suite (PMS) Workspace",
  description: `Visual Room Rack, 7-day Tape Chart, Smart Paste OTA importer, Hourly Micro-Stays, Wedding Group Blocks, GST-slab Folio + UPI QR + Google Review Shield with ${DEFAULT_BRAND.brandName}.`,
};

export default function HotelAppPage() {
  return (
    <ProductAccessGuard productId="hotel-management">
      <HotelWorkspace />
    </ProductAccessGuard>
  );
}
