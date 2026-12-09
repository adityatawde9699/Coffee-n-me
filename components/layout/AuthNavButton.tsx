"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";

/**
 * Client-side auth indicator. Keeping the session check out of the server
 * render path lets the public layout (and all content pages) be statically
 * prerendered / ISR-cached instead of forced dynamic on every request.
 */
export function AuthNavButton() {
  const { data: session, status } = useSession();

  // Reserve the space so the nav doesn't shift when the session resolves
  if (status === "loading") {
    return <div className="hidden h-9 w-[76px] sm:block" aria-hidden="true" />;
  }

  return session ? (
    <Link href="/dashboard" className="nav-link hidden sm:inline">
      Dashboard
    </Link>
  ) : (
    <Link href="/auth/signin" className="nav-link hidden sm:inline">
      Sign in
    </Link>
  );
}
