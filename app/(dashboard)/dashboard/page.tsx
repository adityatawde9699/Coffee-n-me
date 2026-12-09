import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/db/prisma";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  const role = session?.user?.role ?? "READER";
  const isAdmin = role === "ADMIN";
  const authorScope = isAdmin ? {} : { authorId: session?.user?.id };

  // READERs see a simplified view — no post stats or drafts
  if (role === "READER") {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="mb-1 font-heading text-[32px] leading-tight">Overview</h1>
          <p className="text-secondary-text">Signed in as {session?.user?.name} · Reader</p>
        </div>
        <div className="surface max-w-md p-6">
          <h2 className="mb-2 font-heading text-xl">Want to write?</h2>
          <p className="mb-5 text-secondary-text">
            Creating and publishing stories needs Writer access. Ask an admin to upgrade your role.
          </p>
          <Link href="/" className="btn btn-quiet btn-sm">
            Back to reading
          </Link>
        </div>
      </div>
    );
  }

  const [total, published, drafts, subscribers, recentDrafts, recentPublished] =
    await Promise.all([
      prisma.post.count({ where: authorScope }),
      prisma.post.count({ where: { ...authorScope, published: true } }),
      prisma.post.count({ where: { ...authorScope, published: false } }),
      prisma.subscriber.count({ where: { confirmedAt: { not: null }, unsubscribedAt: null } }),
      prisma.post.findMany({
        where: { ...authorScope, published: false },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: { id: true, title: true, updatedAt: true },
      }),
      prisma.post.findMany({
        where: { ...authorScope, published: true },
        orderBy: { publishedAt: "desc" },
        take: 5,
        select: { id: true, title: true, slug: true, publishedAt: true },
      }),
    ]);

  const stats = [
    { name: "Total posts", value: total },
    { name: "Published", value: published },
    { name: "Drafts", value: drafts },
    { name: "Subscribers", value: subscribers },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mb-1 font-heading text-[32px] leading-tight">Overview</h1>
          <p className="text-secondary-text">{isAdmin ? "All stories on the site" : "Your stories"}</p>
        </div>
        <Link href="/dashboard/editor/new" className="btn btn-primary btn-sm">
          New post
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((item) => (
          <div key={item.name} className="surface rounded-xl p-5">
            <dt className="mb-2 text-[13px] text-muted-foreground">{item.name}</dt>
            <dd className="tabular font-heading text-[32px] leading-none">{item.value.toLocaleString("en-US")}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Recent drafts</CardTitle>
          </CardHeader>
          <CardContent>
            {recentDrafts.length > 0 ? (
              <ul className="divide-y divide-border">
                {recentDrafts.map((post) => (
                  <li key={post.id}>
                    <Link
                      href={`/dashboard/editor/${post.id}`}
                      className="group flex h-11 items-center justify-between"
                    >
                      <span className="line-clamp-1 text-foreground transition-colors duration-150 ease-out group-hover:text-primary">
                        {post.title}
                      </span>
                      <span className="tabular ml-4 shrink-0 text-[13px] text-muted-foreground">
                        {format(post.updatedAt, "MMM d")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-muted-foreground">
                No drafts.{" "}
                <Link href="/dashboard/editor/new" className="link">
                  Start a new post
                </Link>
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Recently published</CardTitle>
          </CardHeader>
          <CardContent>
            {recentPublished.length > 0 ? (
              <ul className="divide-y divide-border">
                {recentPublished.map((post) => (
                  <li key={post.id}>
                    <Link
                      href={`/article/${post.slug}`}
                      className="group flex h-11 items-center justify-between"
                    >
                      <span className="line-clamp-1 text-foreground transition-colors duration-150 ease-out group-hover:text-primary">
                        {post.title}
                      </span>
                      <span className="tabular ml-4 shrink-0 text-[13px] text-muted-foreground">
                        {post.publishedAt ? format(post.publishedAt, "MMM d") : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-muted-foreground">Published stories will show up here.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
