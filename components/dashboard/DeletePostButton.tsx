"use client";

import { Trash2 } from "lucide-react";

export function DeletePostButton({ title }: { title: string }) {
  return (
    <button
      type="submit"
      aria-label={`Delete ${title}`}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 ease-out hover:bg-destructive/10 hover:text-destructive"
      onClick={(e) => {
        if (!confirm(`Delete "${title}"? This cannot be undone.`)) {
          e.preventDefault();
        }
      }}
    >
      <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
