import Link from "next/link";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { PublicNav } from "@/components/layout/PublicNav";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav />
      <main id="main-content" className="page-wrap flex-1 pb-12 pt-20 sm:pt-28">
        <p className="meta mb-4">404</p>
        <h1 className="mb-4 max-w-xl text-[40px] leading-[1.08] tracking-[-0.02em] sm:text-5xl">
          This cup is empty
        </h1>
        <p className="mb-10 max-w-md text-lg text-secondary-text">
          The page you&apos;re looking for has been moved, finished, or never brewed.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="btn btn-primary">
            Back home
          </Link>
          <Link href="/archive" className="btn btn-quiet">
            Browse stories
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
