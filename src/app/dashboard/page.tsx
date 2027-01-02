import type { Metadata } from "next";
import { CustomerDashboard } from "@/components/dashboard/CustomerDashboard";

export const metadata: Metadata = {
  title: "Customer Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <CustomerDashboard />;
}
