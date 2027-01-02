import type { Metadata } from "next";
import { BotWorkspace } from "@/components/bot/BotWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";

export const metadata: Metadata = {
  title: "AI Voice & QR Counter Bot Workspace",
  description:
    "Multi-location QR standee studio with Hindi/Hinglish voice mic input and spoken AI replies for counters, posters, visiting cards & expo stalls.",
};

export default function VoiceBotAppPage() {
  return (
    <ProductAccessGuard productId="voice-qr-bot">
      <BotWorkspace channelMode="voice_qr" />
    </ProductAccessGuard>
  );
}
