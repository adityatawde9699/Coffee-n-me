import { ArrowUpRight } from "lucide-react";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Coffee'n me.",
};

const channels = [
  {
    title: "Email",
    desc: "Feedback, story pitches, account requests, or just to say hello.",
    href: "mailto:monkeydluffy55gear5@gmail.com",
    label: "Send an email",
  },
  {
    title: "GitHub",
    desc: "Found a bug or have an idea for the site? Open an issue on the repository.",
    href: "https://github.com/adityatawde9699",
    label: "Open GitHub",
  },
  {
    title: "Write for us",
    desc: "Want to publish here? Email a short pitch and a writing sample.",
    href: "mailto:monkeydluffy55gear5@gmail.com?subject=Writing%20for%20Coffee'n%20me",
    label: "Pitch a story",
  },
];

export default function ContactPage() {
  return (
    <div className="prose-container pb-8 pt-14 sm:pt-20">
      <header className="mb-12">
        <h1 className="enter mb-6 text-[40px] leading-[1.08] tracking-[-0.02em] sm:text-5xl">Get in touch</h1>
        <p
          className="enter text-xl leading-relaxed text-secondary-text md:text-[22px]"
          style={{ ["--d" as string]: "60ms" }}
        >
          The door&apos;s open and the pot is fresh. Pick whichever way suits you.
        </p>
      </header>

      <ul className="border-t border-border">
        {channels.map(({ title, desc, href, label }) => {
          const external = href.startsWith("http");
          return (
            <li key={title} className="border-b border-border">
              <a
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                className="group grid gap-1 py-6 sm:grid-cols-[10rem_1fr_auto] sm:items-baseline sm:gap-8"
              >
                <h2 className="font-heading text-xl transition-colors duration-150 ease-out group-hover:text-primary">
                  {title}
                </h2>
                <p className="text-secondary-text">{desc}</p>
                <span className="mt-2 inline-flex items-center gap-1 font-sans text-sm font-medium text-primary sm:mt-0">
                  {label}
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-150 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
