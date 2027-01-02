import type { Metadata } from "next";
import { HrmWorkspace } from "@/components/hrm/HrmWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Live HRM & Team Tasks Workspace",
  description: `WhatsApp-first task delegation, Hinglish Voice-to-Task, recurring checklists, live employee accountability scoreboard, 1-click HR letters PDF, asset tracking & expense claims with ${DEFAULT_BRAND.brandName}.`,
};

export default function HrmAppPage() {
  return (
    <ProductAccessGuard productId="hrm">
      <HrmWorkspace />
    </ProductAccessGuard>
  );
}
