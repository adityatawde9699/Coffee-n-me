"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import { reportError } from "@/lib/monitoring";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "public", digest: error.digest });
  }, [error]);

  return (
    <div className="page-wrap pb-12 pt-20 sm:pt-28">
      <h1 className="mb-4 max-w-xl text-[40px] leading-[1.08] tracking-[-0.02em] sm:text-5xl">
        This page didn&apos;t load
      </h1>
      <p className="mb-10 max-w-md text-lg text-secondary-text">
        Something went wrong on our side. Try again in a moment; if it keeps happening, let us know.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          <RotateCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Try again
        </button>
        <Link href="/" className="btn btn-quiet">
          Back home
        </Link>
      </div>
    </div>
  );
}
