import type { Metadata } from "next";
import { PublicPassClient } from "@/components/qr/PublicPassClient";

export const metadata: Metadata = {
  title: "Digital Event QR Pass",
  robots: { index: false, follow: false },
};

export default async function PassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PublicPassClient id={id} />;
}
