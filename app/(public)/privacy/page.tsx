import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Coffee'n me handles your data.",
};

export default function PrivacyPage() {
  return (
    <div className="prose-container pb-8 pt-14 sm:pt-20">
      <header className="mb-10">
        <h1 className="enter mb-4 text-[40px] leading-[1.08] tracking-[-0.02em] sm:text-5xl">Privacy Policy</h1>
        <p className="meta">Last updated: June 2026</p>
      </header>

      <div className="article-body">
        <p className="text-xl leading-relaxed text-secondary-text md:text-[22px]">
          We collect as little as possible and never sell what we do collect.
          Here&apos;s the plain-language version.
        </p>

        <section>
          <h2>What we collect</h2>
          <p>
            <strong>Account data.</strong> When you sign in with GitHub or Google, we
            receive your name, email address, and avatar from that provider. We use it
            to create your account and attribute your writing.
          </p>
          <p>
            <strong>Newsletter.</strong> If you subscribe, we store your email address
            for the sole purpose of sending you new stories. Nothing is sent until you
            click the link in the confirmation email, and every email has a link to
            unsubscribe in one click. Emails are delivered through Resend.
          </p>
          <p>
            <strong>Analytics.</strong> We use PostHog to understand how readers use the
            site — page views and general usage patterns, not the contents of your drafts.
          </p>
        </section>

        <section>
          <h2>What we don&apos;t do</h2>
          <p>
            We don&apos;t sell your data, run third-party ad trackers, or share your email
            with anyone. Your drafts are yours; unpublished posts are visible only to you.
          </p>
        </section>

        <section>
          <h2>Where it lives</h2>
          <p>
            Data is stored in a PostgreSQL database hosted on Neon, and images you upload
            are stored on Cloudinary. Both are accessed over encrypted connections.
          </p>
        </section>

        <section>
          <h2>Your choices</h2>
          <p>
            You can request deletion of your account and all associated data by reaching
            out via our <a href="/contact" >contact page</a>.
            We&apos;ll handle it promptly, no questions asked.
          </p>
        </section>
      </div>
    </div>
  );
}
