import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { confirmSubscription } from "@/lib/actions/newsletter";

export const metadata: Metadata = {
  title: "Confirm subscription",
  robots: { index: false, follow: false },
};

/**
 * Confirmation needs a click on this page rather than happening when the
 * link is opened: mail security scanners open every link in an email, and
 * would otherwise confirm addresses on their owners' behalf.
 */
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; status?: string }>;
}) {
  const { token, status } = await searchParams;

  async function confirm(formData: FormData) {
    "use server";
    const result = await confirmSubscription(String(formData.get("token") ?? ""));
    redirect(`/newsletter/confirm?status=${result}`);
  }

  if (status === "confirmed") {
    return (
      <div className="page-wrap prose-container">
        <PageHeader narrow title="You're subscribed" description="New stories will arrive in your inbox. Every email has a link to unsubscribe." />
        <Link href="/" className="btn btn-primary">Back to the stories</Link>
      </div>
    );
  }

  if (status === "expired" || status === "invalid" || !token) {
    return (
      <div className="page-wrap prose-container">
        <PageHeader
          narrow
          title={status === "expired" ? "This link has expired" : "This link doesn't work"}
          description="Confirmation links last 7 days and only the newest one works. Sign up again from the home page to get a fresh link."
        />
        <Link href="/#newsletter" className="btn btn-primary">Sign up again</Link>
      </div>
    );
  }

  return (
    <div className="page-wrap prose-container">
      <PageHeader narrow title="Confirm your subscription" description="One click and new stories will start arriving by email." />
      <form action={confirm}>
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="btn btn-primary">Confirm subscription</button>
      </form>
    </div>
  );
}
