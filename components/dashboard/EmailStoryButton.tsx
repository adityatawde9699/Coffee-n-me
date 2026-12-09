"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, MailCheck } from "lucide-react";
import { sendPostToSubscribers } from "@/lib/actions/newsletter";

const iconButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 ease-out";

/** Admin-only: email a published story to confirmed subscribers, once. */
export function EmailStoryButton({
  postId,
  title,
  sentAt,
  subscriberCount,
}: {
  postId: string;
  title: string;
  sentAt: string | null;
  subscriberCount: number;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  if (sentAt) {
    const label = `Emailed to subscribers on ${new Date(sentAt).toLocaleDateString()}`;
    return (
      <span role="img" aria-label={label} title={label} className={`${iconButton} text-positive`}>
        <MailCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </span>
    );
  }

  const send = () => {
    const who =
      subscriberCount === 1 ? "1 confirmed subscriber" : `${subscriberCount} confirmed subscribers`;
    if (!confirm(`Email "${title}" to ${who}? Each story can only be sent once.`)) return;
    startTransition(async () => {
      try {
        const result = await sendPostToSubscribers(postId);
        if (!result.success) alert(result.message);
      } catch (e) {
        alert(e instanceof Error ? e.message : "Sending failed.");
      }
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      onClick={send}
      disabled={isPending || subscriberCount === 0}
      aria-label={subscriberCount === 0 ? "No confirmed subscribers yet" : `Email ${title} to subscribers`}
      title={subscriberCount === 0 ? "No confirmed subscribers yet" : "Email to subscribers"}
      className={`${iconButton} hover:bg-raised hover:text-foreground disabled:pointer-events-none disabled:opacity-40`}
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      )}
    </button>
  );
}
