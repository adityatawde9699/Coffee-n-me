import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/db/prisma";
import { redirect } from "next/navigation";
import { updateUserRole } from "@/lib/actions/admin";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

const ROLES = ["READER", "WRITER", "ADMIN"] as const;

export default async function UsersPage() {
  const session = await auth();
  if (!session) redirect("/api/auth/signin");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { posts: true } },
    },
  });

  async function setRole(formData: FormData) {
    "use server";
    const userId = String(formData.get("userId"));
    const role = String(formData.get("role")) as (typeof ROLES)[number];
    if (!ROLES.includes(role)) throw new Error("Invalid role");
    await updateUserRole(userId, role);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-1 font-heading text-[32px] leading-tight">Users</h1>
        <p className="text-secondary-text">
          Manage roles and access. Promote readers to writers to let them publish.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm tabular">
          <thead className="border-b border-border">
            <tr>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">User</th>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Posts</th>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Joined</th>
              <th className="h-10 px-5 text-[13px] font-medium text-muted-foreground">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((user) => (
              <tr key={user.id} className="transition-colors duration-150 ease-out hover:bg-raised/40">
                <td className="px-5 py-3">
                  <div className="font-medium text-foreground">{user.name ?? "Unnamed"}</div>
                  <div className="text-[13px] text-muted-foreground">{user.email}</div>
                </td>
                <td className="px-5 py-3 text-muted-foreground">{user._count.posts}</td>
                <td className="px-5 py-3 text-muted-foreground">
                  {format(user.createdAt, "MMM d, yyyy")}
                </td>
                <td className="px-5 py-3">
                  <form action={setRole} className="flex items-center gap-2">
                    <input type="hidden" name="userId" value={user.id} />
                    <select
                      name="role"
                      defaultValue={user.role}
                      aria-label={`Role for ${user.name ?? user.email}`}
                      className="field h-9 w-auto pr-8 text-sm"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r.charAt(0) + r.slice(1).toLowerCase()}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="btn btn-quiet btn-sm h-9"
                    >
                      Save
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
