import { Suspense } from "react";
import { PublicBotClient } from "@/components/bot/PublicBotClient";

export default async function PublicBotPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
      <PublicBotClient slug={slug} />
    </Suspense>
  );
}
