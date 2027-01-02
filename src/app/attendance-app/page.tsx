import type { Metadata } from "next";
import { AttendanceWorkspace } from "@/components/attendance/AttendanceWorkspace";
import { ProductAccessGuard } from "@/components/ProductAccessGuard";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const metadata: Metadata = {
  title: "Live Smart Attendance & Leave Workspace",
  description: `Selfie + GPS geo-fenced attendance, zero-hardware reception kiosk, leave approvals, staff advance khata, and 1-click PDF salary slips with ${DEFAULT_BRAND.brandName}.`,
};

export default function AttendanceAppPage() {
  return (
    <ProductAccessGuard productId="attendance">
      <AttendanceWorkspace />
    </ProductAccessGuard>
  );
}
