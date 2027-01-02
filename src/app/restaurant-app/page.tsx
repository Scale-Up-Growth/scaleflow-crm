import type { Metadata } from "next";
import { RestaurantWorkspace } from "@/components/restaurant/RestaurantWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Live Restaurant AI & POS Workspace",
  description: `Fast GST billing, visual table map, zero-commission QR ordering menu, live KDS, dynamic UPI bill QR, raw stock & wastage tracker, udhaar khata & galla match with ${DEFAULT_BRAND.brandName}.`,
};

export default function RestaurantAppPage() {
  return (
    <ProductAccessGuard productId="restaurant-software">
      <RestaurantWorkspace />
    </ProductAccessGuard>
  );
}
