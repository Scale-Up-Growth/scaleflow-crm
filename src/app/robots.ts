import type { MetadataRoute } from "next";
import { DEFAULT_BRAND } from "@/lib/defaults";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin"],
      },
    ],
    sitemap: `${DEFAULT_BRAND.siteUrl}/sitemap.xml`,
  };
}
