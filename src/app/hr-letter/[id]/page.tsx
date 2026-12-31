import type { Metadata } from "next";
import { HrLetterClient } from "@/components/hrm/HrLetterClient";

export const metadata: Metadata = {
  title: "Printable HR Letter",
  robots: { index: false, follow: false },
};

export default async function HrLetterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <HrLetterClient id={id} />;
}
