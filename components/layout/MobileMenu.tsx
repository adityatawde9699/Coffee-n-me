"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Menu, X } from "lucide-react";
import { SearchBar } from "@/components/layout/SearchBar";
import { primaryLinks } from "@/components/layout/NavLinks";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();

  // Close when navigating to a new page
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock body scroll while open; Escape closes
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    if (open) window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const account = session
    ? { href: "/dashboard", label: "Dashboard" }
    : { href: "/auth/signin", label: "Sign in" };

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="-mr-2 grid h-11 w-11 place-items-center rounded-[10px] text-secondary-text transition-colors duration-150 ease-out hover:text-foreground active:scale-[0.97]"
      >
        {open ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
      </button>

      {/* Portaled to <body>: the header's backdrop-filter would otherwise
          become the containing block for this fixed panel and clip it. */}
      {open &&
        createPortal(
        <div
          id="mobile-menu"
          className="enter fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto border-t border-border bg-background md:hidden"
          style={{ ["--dur-enter" as string]: "220ms" }}
        >
          <nav aria-label="Mobile" className="page-wrap flex flex-col py-6">
            <SearchBar size="lg" className="mb-4" />
            {[...primaryLinks, account].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className="flex h-14 items-center border-b border-border font-heading text-[22px] text-foreground transition-colors duration-150 ease-out last:border-0 hover:text-primary aria-[current=page]:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>,
          document.body
        )}
    </div>
  );
}
