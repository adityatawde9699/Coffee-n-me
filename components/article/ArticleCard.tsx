import { format } from "date-fns";
import Image from "next/image";
import Link from "next/link";

interface ArticleCardProps {
  post: {
    title: string;
    slug: string;
    excerpt: string | null;
    publishedAt: Date | null;
    readingTime: number | null;
    mainImage?: string | null;
    author: {
      name: string | null;
    };
    category: {
      name: string;
      slug: string;
    } | null;
  };
  featured?: boolean;
}

function PublishedDate({ date, long = false }: { date: Date | null; long?: boolean }) {
  if (!date) return <span>Draft</span>;
  return <time dateTime={date.toISOString()}>{format(date, long ? "MMMM d, yyyy" : "MMM d, yyyy")}</time>;
}

/**
 * The whole card is one link (the title's ::after covers it); the category
 * link sits above that layer so it stays separately clickable.
 */
export function ArticleCard({ post, featured = false }: ArticleCardProps) {
  const href = `/article/${post.slug}`;

  if (featured) {
    return (
      <article
        className={`group relative grid items-center gap-8 md:gap-12 ${
          post.mainImage ? "md:grid-cols-[1.15fr_1fr]" : "surface p-8 sm:p-12"
        }`}
      >
        {post.mainImage && (
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-card">
            <Image
              src={post.mainImage}
              alt=""
              fill
              priority
              sizes="(max-width: 768px) 100vw, 55vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            {/* Hairline inside the frame so the photo edge sits on the page */}
            <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/[0.06]" />
          </div>
        )}

        <div className="flex flex-col">
          <div className="meta mb-5 flex items-center gap-2">
            {post.category && (
              <>
                <Link href={`/category/${post.category.slug}`} className="kicker-link relative z-10">
                  {post.category.name}
                </Link>
                <span aria-hidden="true">·</span>
              </>
            )}
            <PublishedDate date={post.publishedAt} long />
          </div>

          <h2 className="mb-5 text-[34px] leading-[1.08] tracking-[-0.015em] sm:text-[44px] lg:text-[52px]">
            <Link
              href={href}
              className="transition-colors duration-150 ease-out after:absolute after:inset-0 after:content-[''] group-hover:text-primary"
            >
              {post.title}
            </Link>
          </h2>

          {post.excerpt && (
            <p className="mb-8 max-w-[34rem] text-lg leading-relaxed text-secondary-text sm:text-xl">{post.excerpt}</p>
          )}

          <Byline name={post.author.name} minutes={post.readingTime} strong />
        </div>
      </article>
    );
  }

  return (
    <article className="group relative flex min-w-0 flex-col">
      {post.mainImage && (
        <div className="relative mb-5 aspect-[3/2] overflow-hidden rounded-xl bg-card">
          <Image
            src={post.mainImage}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/[0.06]" />
        </div>
      )}

      <div className="meta mb-3 flex items-center gap-2">
        {post.category && (
          <>
            <Link href={`/category/${post.category.slug}`} className="kicker-link relative z-10">
              {post.category.name}
            </Link>
            <span aria-hidden="true">·</span>
          </>
        )}
        <PublishedDate date={post.publishedAt} />
      </div>

      <h3 className="mb-2 text-[22px] leading-snug">
        <Link
          href={href}
          className="transition-colors duration-150 ease-out after:absolute after:inset-0 after:content-[''] group-hover:text-primary"
        >
          {post.title}
        </Link>
      </h3>

      {post.excerpt && (
        <p className="mb-4 line-clamp-3 text-base leading-relaxed text-secondary-text">{post.excerpt}</p>
      )}

      <Byline name={post.author.name} minutes={post.readingTime} />
    </article>
  );
}

/** "Author · N min read". Long names truncate; a missing part is left out. */
function Byline({
  name,
  minutes,
  strong = false,
}: {
  name: string | null;
  minutes: number | null;
  strong?: boolean;
}) {
  const hasTime = !!minutes && minutes > 0;
  if (!name && !hasTime) return null;
  return (
    <p className="meta flex min-w-0 items-center gap-2">
      {name && (
        <span className={`min-w-0 truncate ${strong ? "font-medium text-foreground" : ""}`}>{name}</span>
      )}
      {name && hasTime && <span aria-hidden="true">·</span>}
      {hasTime && <span className="shrink-0 whitespace-nowrap">{minutes} min read</span>}
    </p>
  );
}
