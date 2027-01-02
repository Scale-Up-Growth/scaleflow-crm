import { PublicBotClient } from "@/components/bot/PublicBotClient";

export default async function PublicBotPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PublicBotClient slug={slug} />;
}
