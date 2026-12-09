import { getPostBySlug, getRelatedPosts } from "@/lib/db/queries/post";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ReadingProgressCup } from "@/components/article/ReadingProgressCup";
import { PostGrid } from "@/components/article/PostGrid";
import { ArticleJsonLd } from "@/components/seo/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { absoluteUrl } from "@/lib/site";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";

interface ArticlePageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) return {};

  return {
    title: post.title,
    description: post.excerpt || undefined,
    alternates: {
      canonical: absoluteUrl(`/article/${post.slug}`),
    },
    openGraph: {
      title: post.title,
      description: post.excerpt || undefined,
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      authors: [post.author.name || "Editorial Team"],
      images: post.mainImage ? [post.mainImage] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt || undefined,
      images: post.mainImage ? [post.mainImage] : undefined,
    },
  };
}

export const revalidate = 300;

// Prerender the most recent published articles at build; the rest render
// on-demand and are then ISR-cached (dynamicParams defaults to true).
export async function generateStaticParams() {
  try {
    const prisma = (await import("@/lib/db/prisma")).default;
    const posts = await prisma.post.findMany({
      where: { published: true },
      orderBy: { publishedAt: "desc" },
      take: 50,
      select: { slug: true },
    });
    return posts.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = await getRelatedPosts(post.id, post.categoryId);

  return (
    <>
      <ArticleJsonLd post={post} />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          ...(post.category
            ? [{ name: post.category.name, path: `/category/${post.category.slug}` }]
            : []),
          { name: post.title },
        ]}
      />
      <ReadingProgressCup />
      <article className="pb-8">
        <header className="prose-container pb-12 pt-14 sm:pt-20">
          <div className="meta enter mb-6 flex flex-wrap items-center gap-2">
            {post.category && (
              <>
                <Link href={`/category/${post.category.slug}`} className="kicker-link">
                  {post.category.name}
                </Link>
                <span aria-hidden="true">·</span>
              </>
            )}
            {post.publishedAt ? (
              <time dateTime={post.publishedAt.toISOString()}>{format(post.publishedAt, "MMMM d, yyyy")}</time>
            ) : (
              <span>Draft</span>
            )}
            {!!post.readingTime && post.readingTime > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{post.readingTime} min read</span>
              </>
            )}
          </div>

          <h1
            className="enter mb-6 text-[38px] leading-[1.08] tracking-[-0.02em] sm:text-5xl md:text-[56px]"
            style={{ ["--d" as string]: "60ms" }}
          >
            {post.title}
          </h1>

          {post.excerpt && (
            <p
              className="enter mb-10 text-xl leading-relaxed text-secondary-text md:text-[22px]"
              style={{ ["--d" as string]: "120ms" }}
            >
              {post.excerpt}
            </p>
          )}

          <div className="enter flex items-center gap-3 border-t border-border pt-6" style={{ ["--d" as string]: "160ms" }}>
            {post.author.image ? (
              <Image
                src={post.author.image}
                alt=""
                width={40}
                height={40}
                className="h-10 w-10 rounded-full bg-raised object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid h-10 w-10 place-items-center rounded-full bg-raised font-heading text-lg text-secondary-text"
              >
                {(post.author.name ?? "?").charAt(0)}
              </span>
            )}
            <div className="flex flex-col font-sans leading-tight">
              <Link href={`/author/${post.author.id}`} className="text-[15px] font-medium text-foreground hover:text-primary transition-colors duration-150 ease-out">
                {post.author.name}
              </Link>
              <span className="meta">Author</span>
            </div>
          </div>
        </header>

        {post.mainImage && (
          <figure className="enter mx-auto mb-14 w-full max-w-5xl px-5 sm:px-8" style={{ ["--d" as string]: "200ms" }}>
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-card">
              <Image
                src={post.mainImage}
                alt=""
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 1024px"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/[0.06]" />
            </div>
          </figure>
        )}

        <div
          dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(post.content) }}
          className="prose-container article-body"
        />

        {post.tags.length > 0 && (
          <footer className="prose-container mt-16 border-t border-border pt-8">
            <h2 className="sr-only">Tags</h2>
            <ul className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <li key={tag.id}>
                  <Link
                    href={`/tag/${tag.slug}`}
                    className="inline-flex h-8 items-center rounded-md border border-border px-3 font-sans text-sm text-secondary-text transition-colors duration-150 ease-out hover:border-foreground/20 hover:text-foreground"
                  >
                    {tag.name}
                  </Link>
                </li>
              ))}
            </ul>
          </footer>
        )}
      </article>

      {relatedPosts.length > 0 && (
        <section aria-labelledby="related-heading" className="page-wrap mt-24">
          <div className="section-head">
            <h2 id="related-heading">Keep reading</h2>
          </div>
          <PostGrid posts={relatedPosts} />
        </section>
      )}
    </>
  );
}
