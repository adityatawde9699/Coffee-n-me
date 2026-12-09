import prisma from "@/lib/db/prisma";
import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Plus, Edit2, Eye } from "lucide-react";
import { format } from "date-fns";
import { createDraft, deletePost } from "@/lib/actions/post";
import { cn } from "@/lib/utils";
import { DeletePostButton } from "@/components/dashboard/DeletePostButton";
import { EmailStoryButton } from "@/components/dashboard/EmailStoryButton";

export const dynamic = "force-dynamic";

export default async function PostsPage() {
  const session = await auth();

  if (!session) {
    redirect("/api/auth/signin");
  }

  const isAdmin = session.user.role === "ADMIN";

  // Confirmed, still-subscribed readers: the people a story email reaches.
  const subscriberCount = isAdmin
    ? await prisma.subscriber.count({ where: { confirmedAt: { not: null }, unsubscribedAt: null } })
    : 0;

  const posts = await prisma.post.findMany({
    where: isAdmin ? {} : { authorId: session.user.id },
    include: {
      author: {
        select: { name: true }
      },
      category: {
        select: { name: true }
      }
    },
    orderBy: { updatedAt: "desc" },
  });

  async function handleCreate() {
    "use server";
    const post = await createDraft();
    redirect(`/dashboard/editor/${post.id}`);
  }

  async function handleDelete(formData: FormData) {
    "use server";
    const id = String(formData.get("id"));
    await deletePost(id);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mb-1 font-heading text-[32px] leading-tight">My posts</h1>
        <p className="text-secondary-text">
            Manage your drafts and published articles.
          </p>
        </div>
        <form action={handleCreate}>
          <Button type="submit">
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            New post
          </Button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm tabular">
          <thead className="border-b border-border">
            <tr>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Title</th>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Status</th>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Category</th>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Updated</th>
              <th className="h-10 px-5 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {posts.map((post) => (
              <tr key={post.id} className="transition-colors duration-150 ease-out hover:bg-raised/40">
                <td className="px-5 py-3">
                  <div className="mb-0.5 text-[15px] font-medium text-foreground">{post.title}</div>
                  <div className="font-mono text-xs text-muted-foreground">{post.slug}</div>
                </td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center gap-2 text-[13px] text-secondary-text">
                    <span
                      aria-hidden="true"
                      className={cn("h-1.5 w-1.5 rounded-full", post.published ? "bg-positive" : "bg-muted-foreground")}
                    />
                    {post.published ? "Published" : "Draft"}
                  </span>
                </td>
                <td className="px-5 py-3 text-muted-foreground">
                  {post.category?.name || "Uncategorized"}
                </td>
                <td className="px-5 py-3 text-muted-foreground">
                  {format(post.updatedAt, "MMM d, yyyy")}
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={post.published ? `/article/${post.slug}` : `/dashboard/editor/${post.id}`}
                      aria-label={post.published ? `View ${post.title}` : `Preview ${post.title}`}
                      className={buttonVariants({ variant: "ghost", size: "icon" })}
                    >
                      <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/dashboard/editor/${post.id}`}
                      aria-label={`Edit ${post.title}`}
                      className={buttonVariants({ variant: "ghost", size: "icon" })}
                    >
                      <Edit2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                    {isAdmin && post.published && (
                      <EmailStoryButton
                        postId={post.id}
                        title={post.title}
                        sentAt={post.newsletterSentAt?.toISOString() ?? null}
                        subscriberCount={subscriberCount}
                      />
                    )}
                    <form action={handleDelete}>
                      <input type="hidden" name="id" value={post.id} />
                      <DeletePostButton title={post.title} />
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {posts.length === 0 && (
          <div className="px-5 py-12">
            <p className="text-muted-foreground">
              You haven&apos;t started any stories yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
