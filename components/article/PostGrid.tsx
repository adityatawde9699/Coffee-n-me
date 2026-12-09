import { ArticleCard } from "@/components/article/ArticleCard";
import type { ComponentProps } from "react";

type Post = ComponentProps<typeof ArticleCard>["post"] & { id: string };

/** The one grid every post listing uses. */
export function PostGrid({ posts }: { posts: Post[] }) {
  return (
    <div className="grid grid-cols-1 items-start gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <ArticleCard key={post.id} post={post} />
      ))}
    </div>
  );
}
