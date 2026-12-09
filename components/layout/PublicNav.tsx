import Link from "next/link";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { SearchBar } from "@/components/layout/SearchBar";
import { AuthNavButton } from "@/components/layout/AuthNavButton";
import { LogoWordmark } from "@/components/layout/LogoWordmark";
import { NavLinks } from "@/components/layout/NavLinks";

export function PublicNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <nav aria-label="Main" className="page-wrap flex h-16 items-center justify-between gap-6">
        <div className="flex items-center gap-10">
          <Link
            href="/"
            className="-mx-1 rounded-md px-1 text-foreground transition-opacity duration-150 ease-out hover:opacity-80"
            aria-label="Coffee'n me — home"
          >
            <LogoWordmark className="h-9 w-auto" />
          </Link>
          <NavLinks className="hidden items-center gap-7 md:flex" />
        </div>
        <div className="flex items-center gap-3">
          <SearchBar className="hidden w-56 lg:flex" />
          <AuthNavButton />
          <MobileMenu />
        </div>
      </nav>
    </header>
  );
}
