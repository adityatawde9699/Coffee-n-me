import { getCategoriesWithPostCount } from "@/lib/db/queries/category";
import { PageHeader, EmptyState } from "@/components/layout/PageHeader";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Metadata } from "next";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Browse stories by category on Coffee'n me.",
  alternates: { canonical: absoluteUrl("/category") },
};

export const revalidate = 300;

// One-line blurb per known category slug. Anything created later falls back
// to a generic line.
const CATEGORY_BLURBS: Record<string, string> = {
  casual: "Easy reads for a slow afternoon.",
  culture: "Ideas, art, and the world around us.",
  essays: "Longer pieces, written slowly.",
  tech: "Code, tools, and the machines we build.",
  travel: "Notes from the road, one cup at a time.",
};

export default async function CategoriesPage() {
  const categories = await getCategoriesWithPostCount();

  return (
    <div className="page-wrap">
      <PageHeader
        title="Categories"
        description="Every story is filed under one category. Pick one and settle in."
      />

      {categories.length > 0 ? (
        <ul className="-mt-12">
          {categories.map((cat) => (
            <li key={cat.id} className="border-b border-border">
              <Link
                href={`/category/${cat.slug}`}
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-6 sm:grid-cols-[minmax(0,16rem)_1fr_auto] sm:py-8"
              >
                <h2 className="text-[26px] leading-tight transition-colors duration-150 ease-out group-hover:text-primary sm:text-[30px]">
                  {cat.name}
                </h2>
                <p className="col-span-2 row-start-2 text-secondary-text sm:col-span-1 sm:row-start-auto">
                  {CATEGORY_BLURBS[cat.slug] ?? `Stories filed under ${cat.name}.`}
                </p>
                <span className="meta col-start-2 row-start-1 inline-flex items-center gap-2 sm:col-start-auto sm:row-start-auto">
                  {cat._count.posts} {cat._count.posts === 1 ? "story" : "stories"}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No categories yet" action={{ href: "/archive", label: "Browse all stories" }} />
      )}
    </div>
  );
}
