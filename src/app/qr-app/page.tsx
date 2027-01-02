import type { Metadata } from "next";
import { QrWorkspace } from "@/components/qr/QrWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Live QR Check-In & Smart Pass Workspace",
  description: `Generate party/event QR passes, scan with anti-duplicate alerts, run hotel check-in/check-out, and use Smart Google Review Shield with ${DEFAULT_BRAND.brandName}.`,
};

export default function QrAppPage() {
  return (
    <ProductAccessGuard productId="qr-checkin">
      <QrWorkspace />
    </ProductAccessGuard>
  );
}
