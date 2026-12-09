import { Search } from "lucide-react";

/**
 * Progressive-enhancement search box: a plain GET form that submits to /search.
 * Works without JS (server-rendered results page). Rendered in the public nav.
 */
export function SearchBar({
  defaultValue = "",
  className = "",
  size = "sm",
}: {
  defaultValue?: string;
  className?: string;
  size?: "sm" | "lg";
}) {
  return (
    <form action="/search" role="search" className={`relative flex items-center ${className}`}>
      <Search
        className={`pointer-events-none absolute left-3 text-muted-foreground ${size === "lg" ? "h-[18px] w-[18px]" : "h-4 w-4"}`}
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="Search"
        aria-label="Search stories"
        className={`field pl-9 ${size === "lg" ? "" : "h-9 text-sm"}`}
      />
    </form>
  );
}
