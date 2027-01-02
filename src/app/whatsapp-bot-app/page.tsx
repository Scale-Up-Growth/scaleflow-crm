import type { Metadata } from "next";
import { BotWorkspace } from "@/components/bot/BotWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";

export const metadata: Metadata = {
  title: "WhatsApp AI Auto-Closer Workspace",
  description:
    "Connect Meta WhatsApp Cloud API webhook, build Click-to-WhatsApp Ad links, test inside green WhatsApp simulator, and close leads 24x7.",
};

export default function WhatsappBotAppPage() {
  return (
    <ProductAccessGuard productId="whatsapp-ai-bot">
      <BotWorkspace channelMode="whatsapp" />
    </ProductAccessGuard>
  );
}
