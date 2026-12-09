"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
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

interface MobileDashboardNavProps {
  role: string;
  userName?: string | null;
}

export function MobileDashboardNav({ role, userName }: MobileDashboardNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const links = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard, roles: ["READER", "WRITER", "ADMIN"] },
    { name: "My posts", href: "/dashboard/posts", icon: FileText, roles: ["WRITER", "ADMIN"] },
    { name: "New post", href: "/dashboard/editor/new", icon: PlusCircle, roles: ["WRITER", "ADMIN"] },
    { name: "Categories", href: "/dashboard/categories", icon: Grid, roles: ["ADMIN"] },
    { name: "Tags", href: "/dashboard/tags", icon: Tag, roles: ["ADMIN"] },
    { name: "Users", href: "/dashboard/users", icon: Users, roles: ["ADMIN"] },
    { name: "Settings", href: "/dashboard/settings", icon: Settings, roles: ["ADMIN"] },
  ].filter((link) => link.roles.includes(role));

  return (
    <>
      {/* Top bar */}
      <div className="flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md">
        <Link href="/" className="text-foreground" aria-label="Coffee'n me — back to the site">
          <LogoWordmark className="h-7 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="-mr-2 grid h-11 w-11 place-items-center rounded-[10px] text-secondary-text transition-colors duration-150 ease-out hover:text-foreground active:scale-[0.97]"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
        </button>
      </div>

      {/* Drawer */}
      {open && (
        <div className="enter border-b border-border bg-background px-3 pb-4" style={{ ["--dur-enter" as string]: "200ms" }}>
          {userName && (
            <p className="mb-2 border-b border-border px-2.5 py-3 text-[13px] text-muted-foreground">{userName}</p>
          )}
          <nav className="space-y-0.5">
            {links.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex h-11 items-center gap-2.5 rounded-lg px-2.5 text-[15px] transition-colors duration-150 ease-out",
                  pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"))
                    ? "bg-raised text-foreground"
                    : "text-secondary-text hover:bg-raised/60 hover:text-foreground"
                )}
              >
                <item.icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                {item.name}
              </Link>
            ))}
            <Link
              href="/api/auth/signout"
              className="flex h-11 items-center gap-2.5 rounded-lg px-2.5 text-[15px] text-secondary-text transition-colors duration-150 ease-out hover:bg-raised/60 hover:text-foreground"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Sign out
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
