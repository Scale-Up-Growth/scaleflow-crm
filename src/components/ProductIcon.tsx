import {
  Bot,
  Building2,
  Instagram,
  MessageCircle,
  Mic,
  QrCode,
  ScanFace,
  SearchCheck,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import type { ProductItem } from "@/lib/types";

export function ProductIcon({
  icon,
  className = "h-5 w-5",
}: {
  icon: ProductItem["icon"];
  className?: string;
}) {
  switch (icon) {
    case "crm":
      return <TrendingUp className={className} />;
    case "whatsapp":
      return <MessageCircle className={className} />;
    case "bot":
      return <Bot className={className} />;
    case "instagram":
      return <Instagram className={className} />;
    case "voice":
      return <Mic className={className} />;
    case "qr":
      return <QrCode className={className} />;
    case "attendance":
      return <ScanFace className={className} />;
    case "hrm":
      return <Users className={className} />;
    case "restaurant":
      return <UtensilsCrossed className={className} />;
    case "hotel":
      return <Building2 className={className} />;
    case "seo":
      return <SearchCheck className={className} />;
    default:
      return <TrendingUp className={className} />;
  }
}
