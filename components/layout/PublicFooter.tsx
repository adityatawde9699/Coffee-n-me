import Link from "next/link";
import { Mail } from "lucide-react";
import { LogoWordmark } from "@/components/layout/LogoWordmark";
import { GitHubIcon } from "@/components/ui/GitHubIcon";

const columns = [
  {
    title: "Read",
    links: [
      { href: "/archive", label: "Archive" },
      { href: "/category", label: "Categories" },
      { href: "/brews", label: "Brew guide" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function PublicFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-border bg-deep">
      <div className="page-wrap py-16">
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-[2fr_1fr_1fr]">
          <div className="col-span-2 flex flex-col gap-5 md:col-span-1">
            <Link href="/" className="w-fit text-foreground" aria-label="Coffee'n me — home">
              <LogoWordmark className="h-9 w-auto" />
            </Link>
            <p className="max-w-sm text-base leading-relaxed text-secondary-text">
              Stories and essays written slowly, for reading the same way. Pour a cup and stay a while.
            </p>
            <div className="-ml-2.5 flex items-center gap-1">
              <a
                href="https://github.com/adityatawde9699"
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-11 w-11 place-items-center rounded-[10px] text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
                aria-label="GitHub"
              >
                <GitHubIcon className="h-[18px] w-[18px]" />
              </a>
              <a
                href="mailto:monkeydluffy55gear5@gmail.com"
                className="grid h-11 w-11 place-items-center rounded-[10px] text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
                aria-label="Email"
              >
                <Mail className="h-[18px] w-[18px]" strokeWidth={1.5} />
              </a>
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title} className="flex flex-col">
              <h2 className="mb-3 font-sans text-[13px] font-medium text-foreground">{col.title}</h2>
              <ul className="flex flex-col">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex h-9 items-center font-sans text-[15px] text-secondary-text transition-colors duration-150 ease-out hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="meta mt-16 flex flex-col justify-between gap-2 border-t border-border pt-6 sm:flex-row">
          <p>&copy; {currentYear} Coffee&apos;n me</p>
          <p>Written over a lot of coffee</p>
        </div>
      </div>
    </footer>
  );
}
