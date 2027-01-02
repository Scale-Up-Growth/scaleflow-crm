import type { Metadata } from "next";
import { BotWorkspace } from "@/components/bot/BotWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: `AI Sales Closer Bot Workspace | ${DEFAULT_BRAND.brandName}`,
  description:
    "Build, train, test, embed & share your own 24x7 AI Sales Closer Bot with loss-without-buying ROI pitching and 1-click CRM lead sync.",
};

export default function BotAppPage() {
  return (
    <ProductAccessGuard productId="ai-sales-bot">
      <BotWorkspace />
    </ProductAccessGuard>
  );
}
