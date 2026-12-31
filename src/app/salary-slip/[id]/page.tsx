import type { Metadata } from "next";
import { SalarySlipClient } from "@/components/attendance/SalarySlipClient";

export const metadata: Metadata = {
  title: "Employee Salary Slip",
  robots: { index: false, follow: false },
};

export default async function SalarySlipPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SalarySlipClient id={id} />;
}
