import type { Metadata } from "next";
import { BotWorkspace } from "@/components/bot/BotWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";

export const metadata: Metadata = {
  title: "Instagram DM & Comment AI Workspace",
  description:
    "Turn viral Instagram Reel comments like PRICE or LINK into instant Auto-DMs with AI objection handling and CRM lead capture.",
};

export default function InstagramBotAppPage() {
  return (
    <ProductAccessGuard productId="instagram-ai-bot">
      <BotWorkspace channelMode="instagram" />
    </ProductAccessGuard>
  );
}
