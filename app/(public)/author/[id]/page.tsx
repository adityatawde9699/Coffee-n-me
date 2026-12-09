import { getPostsByAuthor } from "@/lib/db/queries/post";
import { getUserById } from "@/lib/db/queries/user";
import { notFound } from "next/navigation";
import { PostGrid } from "@/components/article/PostGrid";
import { EmptyState } from "@/components/layout/PageHeader";
import { absoluteUrl } from "@/lib/site";
import { Metadata } from "next";
import Image from "next/image";
import { toJsonLd } from "@/lib/seo/json-ld";

interface AuthorPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const revalidate = 300;

export async function generateMetadata({ params }: AuthorPageProps): Promise<Metadata> {
  const { id } = await params;
  const author = await getUserById(id);
  if (!author) return {};
  return {
    title: author.name ?? "Author",
    description: `Stories by ${author.name ?? "a contributing writer"} on Coffee'n me.`,
    alternates: { canonical: absoluteUrl(`/author/${id}`) },
  };
}

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { id } = await params;
  const author = await getUserById(id);
  
  if (!author) {
    notFound();
  }

  const posts = await getPostsByAuthor(id);

  const profileJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: author.name ?? "Contributing writer",
      url: absoluteUrl(`/author/${id}`),
      ...(author.image ? { image: author.image } : {}),
    },
  };

  return (
    <div className="page-wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(profileJsonLd) }}
      />
      <header className="mb-12 flex items-center gap-6 border-b border-border pb-10 pt-14 sm:pb-12 sm:pt-20">
        {author.image ? (
          <Image
            src={author.image}
            alt=""
            width={80}
            height={80}
            className="h-20 w-20 shrink-0 rounded-full bg-raised object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-raised font-heading text-3xl text-secondary-text"
          >
            {(author.name ?? "?").charAt(0)}
          </span>
        )}
        <div>
          <h1 className="mb-1 text-[36px] leading-tight tracking-[-0.02em] sm:text-5xl">{author.name}</h1>
          <p className="meta">
            Writer at Coffee&apos;n me · {posts.length} {posts.length === 1 ? "story" : "stories"}
          </p>
        </div>
      </header>

      {posts.length > 0 ? (
        <PostGrid posts={posts} />
      ) : (
        <EmptyState title="No published stories yet" />
      )}
    </div>
  );
}
