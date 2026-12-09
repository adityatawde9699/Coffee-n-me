import Link from "next/link";
import { Metadata } from "next";
import { siteConfig } from "@/lib/site";
import { personJsonLd, toJsonLd, WEBSITE_ID } from "@/lib/seo/json-ld";

export const metadata: Metadata = {
  title: "About",
  description:
    "Coffee'n me (also written Coffee n me or coffeenme) is Aditya Tawde's blog about coffee, local AI and building software.",
};

const values = [
  {
    title: "Thoughtful reading",
    desc: "Every piece is written for depth, not clicks. Quality over quantity.",
  },
  {
    title: "Honest writing",
    desc: "I write what I actually think and what I've actually tried, not what the algorithm wants to hear.",
  },
  {
    title: "Built with care",
    desc: "From the typeface to the margins, every detail is chosen to make reading a pleasure.",
  },
];

export default function AboutPage() {
  return (
    <div className="prose-container pb-8 pt-14 sm:pt-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: toJsonLd({
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: `About ${siteConfig.name}`,
            isPartOf: { "@id": WEBSITE_ID },
            mainEntity: personJsonLd(),
          }),
        }}
      />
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
          Coffee&apos;n me (you may have seen it written Coffee n me, or coffeenme) is the blog of{" "}
          <a href={siteConfig.author.sameAs[0]}>{siteConfig.author.name}</a>, a developer who builds local-first
          software and drinks a lot of coffee while doing it.
        </p>
        <p>
          It covers two things. Coffee: how to brew a better cup at home, which beans to start with, and the
          mistakes worth avoiding. And software: local AI, agents, and the open-source projects I build, such
          as Sonara, Cognate and Amadeus, written up with what worked, what didn&apos;t, and the numbers.
        </p>
        <p>
          Great writing deserves to be read unhurriedly, the way you&apos;d enjoy a good cup of coffee. No
          algorithmic noise, no infinite scroll, just stories worth your time.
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
