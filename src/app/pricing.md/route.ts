import { DEFAULT_BRAND, DEFAULT_PLANS, DEFAULT_PRODUCTS } from "@/lib/defaults";

export async function GET() {
  const lines: string[] = [
    `# ${DEFAULT_BRAND.brandName} — Per-Product Pricing & Roadmap (India / INR)`,
    "",
    `Legal Entity: ${DEFAULT_BRAND.legalEntity}`,
    `Tagline: ${DEFAULT_BRAND.tagline}`,
    `Note: All prices exclude 18% GST. Valid GST invoices with ITC are issued on every purchase.`,
    `Auto-Pay: Supports Credit Card & UPI Auto-Pay (Razorpay Subscriptions / RBI e-Mandate). Cancel anytime.`,
    "",
  ];

  for (const prod of DEFAULT_PRODUCTS) {
    lines.push(`## ${prod.name} (\`/${prod.slug}\`) — Status: ${prod.status}`);
    lines.push(prod.tagline);
    lines.push("");
    const prodPlans = DEFAULT_PLANS.filter((p) => p.productId === prod.id);
    for (const p of prodPlans) {
      lines.push(`### ${p.name}${p.highlighted ? " (Most Popular)" : ""}`);
      lines.push(
        p.annualOnly
          ? `- ₹${Math.round(p.annualPrice / 12).toLocaleString("en-IN")}/month (billed annually at ₹${p.annualPrice.toLocaleString("en-IN")}/year)`
          : `- ₹${Math.round(p.annualPrice / 12).toLocaleString("en-IN")}/month (billed annually at ₹${p.annualPrice.toLocaleString("en-IN")}/year) | Or ₹${p.monthlyPrice.toLocaleString("en-IN")}/month billed monthly`
      );
      for (const f of p.features) {
        lines.push(`  - ${f}`);
      }
      lines.push("");
    }
  }

  lines.push("## Contact");
  lines.push(`- Email: ${DEFAULT_BRAND.supportEmail}`);
  lines.push(`- Phone: ${DEFAULT_BRAND.supportPhone}`);
  lines.push(`- Live Demo: ${DEFAULT_BRAND.siteUrl}/app`);

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
