import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/db/prisma";
import { redirect } from "next/navigation";
import { createCategory, deleteCategory } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const session = await auth();
  if (!session) redirect("/api/auth/signin");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { posts: true } } },
  });

  async function handleDelete(formData: FormData) {
    "use server";
    await deleteCategory(String(formData.get("id")));
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-1 font-heading text-[32px] leading-tight">Categories</h1>
        <p className="text-secondary-text">
          Organize stories into sections.
        </p>
      </div>

      <form action={createCategory} className="flex items-end gap-3 max-w-md">
        <div className="flex-1 space-y-2">
          <Label htmlFor="name">New category</Label>
          <Input id="name" name="name" placeholder="e.g. Culture" required />
        </div>
        <Button type="submit">
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Add
        </Button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm tabular">
          <thead className="border-b border-border">
            <tr>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Name</th>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Slug</th>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Posts</th>
              <th className="h-10 px-5 text-right" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((cat) => (
              <tr key={cat.id} className="transition-colors duration-150 ease-out hover:bg-raised/40">
                <td className="px-5 py-3 font-medium">{cat.name}</td>
                <td className="px-5 py-3 text-muted-foreground font-mono text-xs">{cat.slug}</td>
                <td className="px-5 py-3 text-muted-foreground">{cat._count.posts}</td>
                <td className="px-5 py-3 text-right">
                  <form action={handleDelete}>
                    <input type="hidden" name="id" value={cat.id} />
                    <button
                      type="submit"
                      aria-label={`Delete ${cat.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 ease-out hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {categories.length === 0 && (
          <div className="px-5 py-12">
            <p className="text-muted-foreground">
              No categories yet. Add your first one above.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
