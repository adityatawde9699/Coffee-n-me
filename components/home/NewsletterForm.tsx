"use client";

import { useState, useTransition } from "react";
import { subscribeToNewsletter } from "@/lib/actions/newsletter";
import { Check, Loader2 } from "lucide-react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    startTransition(async () => {
      const result = await subscribeToNewsletter(email);
      setMessage(result.message);
      setSucceeded(result.success);
      if (result.success) setEmail("");
    });
  }

  return (
    <div className="flex w-full flex-col gap-3 md:w-auto">
      <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          disabled={isPending}
          aria-describedby={message ? "newsletter-status" : undefined}
          className="field disabled:opacity-60 sm:flex-1 md:w-72"
        />
        <button type="submit" disabled={isPending} className="btn btn-primary">
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : succeeded ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : null}
          Subscribe
        </button>
      </form>
      <p
        id="newsletter-status"
        role="status"
        className={`min-h-5 font-sans text-sm ${succeeded ? "text-positive" : "text-destructive"}`}
      >
        {message}
      </p>
    </div>
  );
}
