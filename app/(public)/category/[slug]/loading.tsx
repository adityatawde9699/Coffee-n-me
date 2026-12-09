import { ListingSkeleton } from "@/components/article/ArticleCardSkeleton";

export default function CategoryLoading() {
  return <ListingSkeleton count={6} back />;
}
