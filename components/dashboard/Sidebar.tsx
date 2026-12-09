"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Settings,
  LogOut,
  Users,
  Grid,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoWordmark } from "@/components/layout/LogoWordmark";

const rowBase =
  "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 ease-out";
const rowActive = "bg-raised text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]";
const rowIdle = "text-secondary-text hover:bg-raised/60 hover:text-foreground";
const sectionLabel = "mb-2 px-2.5 font-sans text-[13px] font-medium text-muted-foreground";

const writerNavigation = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true },
  { name: "My posts", href: "/dashboard/posts", icon: FileText, exact: false },
  { name: "New post", href: "/dashboard/editor/new", icon: PlusCircle, exact: false },
];

const adminNavigation = [
  { name: "Categories", href: "/dashboard/categories", icon: Grid, exact: false },
  { name: "Tags", href: "/dashboard/tags", icon: Tag, exact: false },
  { name: "Users", href: "/dashboard/users", icon: Users, exact: false },
  { name: "Site settings", href: "/dashboard/settings", icon: Settings, exact: false },
];

interface SidebarProps {
  role: string;
  userName?: string | null;
}

export function Sidebar({ role, userName }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-deep">
      {/* Logo */}
      <div className="flex h-16 items-center px-5">
        <Link href="/" className="text-foreground transition-opacity duration-150 ease-out hover:opacity-80" aria-label="Coffee'n me — back to the site">
          <LogoWordmark className="h-8 w-auto" />
        </Link>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {/* Writer section — shown to WRITER and ADMIN */}
        {(role === "WRITER" || role === "ADMIN") && (
          <div>
            <h3 className={sectionLabel}>
              Writer
            </h3>
            <nav className="space-y-0.5">
              {writerNavigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    rowBase,
                    isActive(item.href, item.exact) ? rowActive : rowIdle
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>
        )}

        {/* Overview for READERs */}
        {role === "READER" && (
          <div>
            <h3 className={sectionLabel}>
              Account
            </h3>
            <nav className="space-y-0.5">
              <Link
                href="/dashboard"
                className={cn(
                  rowBase,
                  pathname === "/dashboard" ? rowActive : rowIdle
                )}
              >
                <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                Overview
              </Link>
            </nav>
            <div className="mt-4 rounded-lg border border-border px-3 py-3">
              <p className="text-[13px] leading-5 text-muted-foreground">
                You have reader access. Contact an admin to become a writer.
              </p>
            </div>
          </div>
        )}

        {/* Admin section */}
        {role === "ADMIN" && (
          <div>
            <h3 className={sectionLabel}>
              Admin
            </h3>
            <nav className="space-y-0.5">
              {adminNavigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    rowBase,
                    isActive(item.href, item.exact) ? rowActive : rowIdle
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </div>

      {/* Footer: user name + logout */}
      <div className="space-y-1 border-t border-border p-3">
        {userName && <p className="truncate px-2.5 py-1 text-[13px] text-muted-foreground">{userName}</p>}
        <Link href="/api/auth/signout" className={cn(rowBase, rowIdle)}>
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          Sign out
        </Link>
      </div>
    </div>
  );
}
