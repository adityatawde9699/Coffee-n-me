import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

/**
 * The one page-title block for listing and info pages: an optional back
 * link, the title in the display serif, a plain description, and an optional
 * slot (filters, counts) underneath.
 */
export function PageHeader({
  title,
  description,
  back,
  children,
  narrow = false,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
  narrow?: boolean;
}) {
  return (
    <header className={`pb-10 pt-14 sm:pb-12 sm:pt-20 ${narrow ? "" : "border-b border-border"} mb-12`}>
      {back && (
        <Link
          href={back.href}
          className="nav-link group mb-8 inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:-translate-x-0.5"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {back.label}
        </Link>
      )}
      <h1 className="enter mb-4 text-[40px] leading-[1.08] tracking-[-0.02em] sm:text-5xl">{title}</h1>
      {description && (
        <p
          className="enter max-w-[38rem] text-lg leading-relaxed text-secondary-text"
          style={{ ["--d" as string]: "60ms" }}
        >
          {description}
        </p>
      )}
      {children && <div className="mt-8">{children}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="py-16 sm:py-24">
      <p className="mb-2 font-heading text-2xl">{title}</p>
      {body && <p className="mb-6 text-secondary-text">{body}</p>}
      {action && (
        <Link href={action.href} className="link font-sans text-[15px]">
          {action.label}
        </Link>
      )}
    </div>
  );
}
