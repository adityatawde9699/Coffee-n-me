"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import { reportError } from "@/lib/monitoring";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "dashboard", digest: error.digest });
  }, [error]);

  return (
    <div className="max-w-md pt-10">
      <h1 className="mb-3 font-heading text-[32px] leading-tight">Something went wrong</h1>
      <p className="mb-8 text-secondary-text">
        {error.message === "Unauthorized"
          ? "You don't have permission to do that."
          : "This part of your dashboard didn't load. Try again in a moment."}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary btn-sm">
          <RotateCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Try again
        </button>
        <Link href="/dashboard" className="btn btn-quiet btn-sm">
          Back to overview
        </Link>
      </div>
    </div>
  );
}
