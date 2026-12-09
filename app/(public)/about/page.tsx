import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "About Coffee'n me — a calm space for reading and writing.",
};

const values = [
  {
    title: "Thoughtful reading",
    desc: "Every piece is written for depth, not clicks. Quality over quantity.",
  },
  {
    title: "Honest writing",
    desc: "We write what we actually think, not what the algorithm wants to hear.",
  },
  {
    title: "Built with care",
    desc: "From the typeface to the margins, every detail is chosen to make reading a pleasure.",
  },
];

export default function AboutPage() {
  return (
    <div className="prose-container pb-8 pt-14 sm:pt-20">
      <header className="mb-10">
        <h1 className="enter mb-6 text-[40px] leading-[1.08] tracking-[-0.02em] sm:text-5xl">
          About Coffee&apos;n me
        </h1>
        <p
          className="enter text-xl leading-relaxed text-secondary-text md:text-[22px]"
          style={{ ["--d" as string]: "60ms" }}
        >
          A calm corner of the internet, where words brew slowly and ideas are served warm.
        </p>
      </header>

      <div className="article-body">
        <p>
          Great writing deserves to be read unhurriedly, the way you&apos;d enjoy a good cup of coffee. No
          algorithmic noise, no infinite scroll — just thoughtful stories for curious minds.
        </p>
        <p>
          This publication sits where technology, culture and everyday life meet. We write essays that ask
          bigger questions, explore ideas that don&apos;t fit into a post, and share stories worth your time.
        </p>
      </div>

      <section aria-labelledby="values-heading" className="mt-16 border-t border-border pt-10">
        <h2 id="values-heading" className="mb-8 text-2xl">
          What we care about
        </h2>
        <dl className="divide-y divide-border">
          {values.map(({ title, desc }) => (
            <div key={title} className="grid gap-1 py-5 sm:grid-cols-[12rem_1fr] sm:gap-8">
              <dt className="font-heading text-lg">{title}</dt>
              <dd className="text-secondary-text">{desc}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-16 flex flex-wrap items-center gap-3">
        <Link href="/archive" className="btn btn-primary">
          Browse the archive
        </Link>
        <Link href="/contact" className="btn btn-quiet">
          Get in touch
        </Link>
      </div>
    </div>
  );
}
