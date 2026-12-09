import { absoluteUrl, siteConfig } from "@/lib/site";
import { toJsonLd, AUTHOR_ID, LOGO_URL, WEBSITE_ID } from "@/lib/seo/json-ld";

interface ArticleJsonLdProps {
  post: {
    title: string;
    excerpt: string | null;
    slug: string;
    publishedAt: Date | null;
    updatedAt: Date;
    mainImage: string | null;
    category: { name: string; slug: string } | null;
    author: {
      id: string;
      name: string | null;
      image: string | null;
    };
  };
}

export function ArticleJsonLd({ post }: ArticleJsonLdProps) {
  const url = absoluteUrl(`/article/${post.slug}`);
  const image = post.mainImage || absoluteUrl(`/article/${post.slug}/opengraph-image`);

  const isOwner = post.author.name === siteConfig.author.name;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt ?? undefined,
    image,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: post.author.name || "Editorial Team",
      url: absoluteUrl(`/author/${post.author.id}`),
      // The site owner is one entity across every page.
      ...(isOwner && { "@id": AUTHOR_ID, sameAs: [...siteConfig.author.sameAs] }),
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      alternateName: [...siteConfig.alternateNames],
      url: absoluteUrl("/"),
      logo: {
        "@type": "ImageObject",
        url: LOGO_URL,
      },
    },
    isPartOf: { "@id": WEBSITE_ID },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    ...(post.category && { articleSection: post.category.name }),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: toJsonLd(jsonLd) }}
    />
  );
}
