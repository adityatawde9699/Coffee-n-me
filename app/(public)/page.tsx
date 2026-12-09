import { getFeaturedPost, getLatestPosts } from "@/lib/db/queries/post";
import { ArticleCard } from "@/components/article/ArticleCard";
import { PostGrid } from "@/components/article/PostGrid";
import { NewsletterForm } from "@/components/home/NewsletterForm";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { toJsonLd, websiteJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export default async function HomePage() {
  const featuredPost = await getFeaturedPost();
  const latestPosts = (await getLatestPosts(7))
    .filter((post) => post.id !== featuredPost?.id)
    .slice(0, 6);

  return (
    <div>
      {/* Site name and its other spellings, for search results and brand searches */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(websiteJsonLd()) }} />

      {/* Hero: type on the plain ground; the featured story is the visual */}
      <section className="page-wrap pb-14 pt-16 sm:pb-20 sm:pt-24">
        <div className="max-w-[46rem]">
          <h1 className="enter mb-6 text-[40px] leading-[1.06] tracking-[-0.02em] sm:text-[56px] lg:text-[64px]">
            Stories and essays, written slowly and meant to be read the same way
          </h1>
          <p
            className="enter mb-10 max-w-[36rem] text-lg leading-relaxed text-secondary-text sm:text-xl"
            style={{ ["--d" as string]: "60ms" }}
          >
            Coffee&apos;n me is a slow blog about brewing better coffee, local AI and building software. Pour a
            cup, settle in, and read something worth your time.
          </p>
          <div className="enter flex flex-wrap items-center gap-3" style={{ ["--d" as string]: "120ms" }}>
            <Link href="/archive" className="btn btn-primary">
              Read the latest
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link href="/about" className="btn btn-quiet">
              About the blog
            </Link>
          </div>
        </div>
      </section>

      {/* Featured story */}
      {featuredPost && (
        <section aria-label="Featured story" className="page-wrap enter mb-24 sm:mb-32" style={{ ["--d" as string]: "180ms" }}>
          <ArticleCard post={featuredPost} featured />
        </section>
      )}

      {/* Latest stories */}
      <section aria-labelledby="latest-heading" className="page-wrap">
        <div className="section-head">
          <h2 id="latest-heading">Latest stories</h2>
          <Link href="/archive" className="nav-link inline-flex items-center gap-1.5 text-sm">
            Archive
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {latestPosts.length > 0 ? (
          <PostGrid posts={latestPosts} />
        ) : !featuredPost ? (
          <div className="py-20">
            <p className="mb-2 font-heading text-2xl">No stories published yet</p>
            <p className="text-secondary-text">Check back soon for the first one.</p>
          </div>
        ) : null}
      </section>

      {/* Newsletter */}
      <section id="newsletter" aria-labelledby="newsletter-heading" className="page-wrap mt-24 scroll-mt-24 sm:mt-32">
        <div className="surface grid items-center gap-8 p-8 sm:p-12 md:grid-cols-[1fr_auto] md:gap-16">
          <div className="max-w-md">
            <h2 id="newsletter-heading" className="mb-3 text-[28px] leading-tight sm:text-[32px]">
              New stories by email
            </h2>
            <p className="text-secondary-text">One email when a new story is published. Nothing else, and you can unsubscribe any time.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
