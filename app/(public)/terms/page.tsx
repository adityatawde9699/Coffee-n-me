import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The ground rules for using Coffee'n me.",
};

export default function TermsPage() {
  return (
    <div className="prose-container pb-8 pt-14 sm:pt-20">
      <header className="mb-10">
        <h1 className="enter mb-4 text-[40px] leading-[1.08] tracking-[-0.02em] sm:text-5xl">Terms of Service</h1>
        <p className="meta">Last updated: June 2026</p>
      </header>

      <div className="article-body">
        <p className="text-xl leading-relaxed text-secondary-text md:text-[22px]">
          Coffee&apos;n me is a calm place to read and write. These terms exist to keep
          it that way.
        </p>

        <section>
          <h2>Your account</h2>
          <p>
            You sign in through GitHub or Google and are responsible for activity under
            your account. You must be old enough to hold an account with those providers
            to use ours.
          </p>
        </section>

        <section>
          <h2>Your writing</h2>
          <p>
            You own everything you publish here. By posting, you grant Coffee&apos;n me a
            license to display and distribute your work on the platform — nothing more.
            Delete a post and that license ends with it.
          </p>
          <p>
            Don&apos;t publish content you don&apos;t have the right to share, and
            don&apos;t use the platform for spam, harassment, or anything illegal. We
            reserve the right to remove content or accounts that break these rules.
          </p>
        </section>

        <section>
          <h2>The service</h2>
          <p>
            We work hard to keep the site available and your work safe, but the service
            is provided &quot;as is&quot; without warranties. We may update features over
            time; if we ever make a change that meaningfully affects your content,
            we&apos;ll say so.
          </p>
        </section>

        <section>
          <h2>Questions</h2>
          <p>
            Anything unclear? Reach out via our{" "}
            <a href="/contact" >contact page</a> —
            we&apos;re happy to talk it through over a virtual coffee.
          </p>
        </section>
      </div>
    </div>
  );
}
