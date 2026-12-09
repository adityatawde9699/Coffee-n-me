import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { unsubscribe } from "@/lib/actions/newsletter";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};

/**
 * Unsubscribing takes a click here (link scanners open every URL in an
 * email). Mail clients' own unsubscribe buttons use the one-click endpoint
 * at /api/newsletter/unsubscribe instead.
 */
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; status?: string }>;
}) {
  const { token, status } = await searchParams;

  async function leave(formData: FormData) {
    "use server";
    const result = await unsubscribe(String(formData.get("token") ?? ""));
    redirect(`/newsletter/unsubscribe?status=${result}`);
  }

  if (status === "unsubscribed") {
    return (
      <div className="page-wrap prose-container">
        <PageHeader narrow title="You're unsubscribed" description="You won't get any more emails from us. The stories are still here whenever you want them." />
        <Link href="/" className="btn btn-quiet">Back to the stories</Link>
      </div>
    );
  }

  if (status === "invalid" || !token) {
    return (
      <div className="page-wrap prose-container">
        <PageHeader narrow title="This link doesn't work" description="Use the unsubscribe link from the most recent email you received, or reply to it and we'll remove you." />
        <Link href="/" className="btn btn-quiet">Back to the stories</Link>
      </div>
    );
  }

  return (
    <div className="page-wrap prose-container">
      <PageHeader narrow title="Unsubscribe" description="Stop getting new stories by email. You can sign up again any time." />
      <form action={leave}>
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="btn btn-primary">Unsubscribe</button>
      </form>
    </div>
  );
}
