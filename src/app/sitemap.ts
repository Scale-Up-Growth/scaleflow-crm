import type { MetadataRoute } from "next";
import { DEFAULT_BLOG_POSTS, DEFAULT_BRAND, DEFAULT_PRODUCTS } from "@/lib/defaults";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = DEFAULT_BRAND.siteUrl;
  const staticPaths = [
    "",
    "/pricing",
    "/blueprint",
    "/blog",
    "/contact",
    "/terms",
    "/privacy",
    "/refund-policy",
    "/app",
    "/lead-form",
    ...DEFAULT_PRODUCTS.map((p) => `/${p.slug}`),
    ...DEFAULT_BLOG_POSTS.filter((b) => b.published).map((b) => `/blog/${b.slug}`),
  ];

  return staticPaths.map((p) => ({
    url: `${base}${p}`,
    lastModified: new Date(),
    changeFrequency: p === "" || p === "/pricing" ? "weekly" : "monthly",
    priority: p === "" ? 1 : p === "/crm" || p === "/pricing" ? 0.9 : 0.7,
  }));
}
