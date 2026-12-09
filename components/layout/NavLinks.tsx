"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const primaryLinks = [
  { href: "/archive", label: "Archive" },
  { href: "/category", label: "Categories" },
  { href: "/brews", label: "Brew guide" },
  { href: "/about", label: "About" },
];

/** Primary navigation links; marks the current section with aria-current. */
export function NavLinks({ className = "" }: { className?: string }) {
  const pathname = usePathname();

  return (
    <div className={className}>
      {primaryLinks.map((link) => {
        const current = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className="nav-link"
          >
            {link.label}
          </Link>
        );
      })}
    </div>
  );
}
