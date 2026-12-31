import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { ProductPageClient } from "@/components/ProductPageClient";
import { DEFAULT_BRAND, DEFAULT_PRODUCTS } from "@/lib/defaults";

const product = DEFAULT_PRODUCTS.find((p) => p.id === "attendance")!;

export const metadata: Metadata = {
  title: product.seoTitle,
  description: product.seoDescription,
  alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/${product.slug}` },
  openGraph: {
    title: product.seoTitle,
    description: product.seoDescription,
    url: `${DEFAULT_BRAND.siteUrl}/${product.slug}`,
  },
};

export default function AttendancePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: `${DEFAULT_BRAND.brandName} ${product.name}`,
          description: product.seoDescription,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web, Android, iOS",
        }}
      />
      <ProductPageClient productId="attendance" />
    </>
  );
}
