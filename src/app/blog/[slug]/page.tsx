import type { Metadata } from "next";
import { BlogDetailClient } from "@/components/BlogDetailClient";
import { JsonLd } from "@/components/JsonLd";
import { DEFAULT_BLOG_POSTS, DEFAULT_BRAND } from "@/lib/defaults";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = DEFAULT_BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return { title: "Guide" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `${DEFAULT_BRAND.siteUrl}/blog/${post.slug}` },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = DEFAULT_BLOG_POSTS.find((p) => p.slug === slug);
  return (
    <>
      {post && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.excerpt,
            datePublished: post.publishedAt,
            author: { "@type": "Organization", name: DEFAULT_BRAND.brandName },
          }}
        />
      )}
      <BlogDetailClient slug={slug} />
    </>
  );
}
