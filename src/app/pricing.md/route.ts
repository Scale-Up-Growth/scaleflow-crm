import { DEFAULT_BRAND, DEFAULT_PLANS, DEFAULT_PRODUCTS } from "@/lib/defaults";

export async function GET() {
  const lines: string[] = [
    `# ${DEFAULT_BRAND.brandName} — Pricing & Product Catalog (India / INR)`,
    "",
    `Legal Entity: ${DEFAULT_BRAND.legalEntity}`,
    `Tagline: ${DEFAULT_BRAND.tagline}`,
    `Note: All prices exclude 18% GST. Valid GST invoices with ITC are issued on every purchase.`,
    "",
    "## Live Pricing Plans (Sales CRM & WhatsApp AI — Unlimited Users)",
    "",
    ...DEFAULT_PLANS.flatMap((p) => [
      `### ${p.name}${p.highlighted ? " (Most Popular)" : ""}`,
      `- ${p.tagline}`,
      p.annualOnly
        ? `- Annual Only: ₹${p.annualPrice.toLocaleString("en-IN")}/year (~₹${Math.round(p.annualPrice / 12).toLocaleString("en-IN")}/month)`
        : `- Monthly: ₹${p.monthlyPrice.toLocaleString("en-IN")}/month | Annual: ₹${p.annualPrice.toLocaleString("en-IN")}/year (Save ₹${(p.monthlyPrice * 12 - p.annualPrice).toLocaleString("en-IN")})`,
      ...p.features.map((f) => `  - ${f}`),
      "",
    ]),
    "## Product Suite Roadmap",
    "",
    ...DEFAULT_PRODUCTS.map(
      (prod) => `- **${prod.name}** (\`/${prod.slug}\`) — Status: ${prod.status}`
    ),
    "",
    "## Contact",
    `- Email: ${DEFAULT_BRAND.supportEmail}`,
    `- Phone: ${DEFAULT_BRAND.supportPhone}`,
    `- Live Demo: ${DEFAULT_BRAND.siteUrl}/app`,
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
