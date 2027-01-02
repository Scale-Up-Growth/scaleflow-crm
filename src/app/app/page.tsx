import type { Metadata } from "next";
import { CrmWorkspace } from "@/components/crm/CrmWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Live Sales CRM & WhatsApp AI Workspace",
  description: `Try ${DEFAULT_BRAND.brandName} interactive Sales CRM live with Hinglish Voice-to-CRM, Kanban pipeline, Power Calling Queue, and trackable GST quotations.`,
};

export default function AppPage() {
  return (
    <ProductAccessGuard productId="sales-crm" aliasProductIds={["whatsapp-automation"]}>
      <CrmWorkspace />
    </ProductAccessGuard>
  );
}
