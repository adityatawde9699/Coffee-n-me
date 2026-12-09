/** Single source of truth for site-wide identity used by SEO/metadata. */
export const siteConfig = {
  name: "Coffee'n me",
  /**
   * Other ways people type the name. Published as the WebSite's alternateName
   * so searches for any of them can resolve to this site.
   */
  alternateNames: ["Coffee n me", "Coffee n Me", "CoffeeNMe", "coffeenme", "Coffee and me"],
  url: process.env.NEXT_PUBLIC_APP_URL || "https://coffeenme.vercel.app",
  description:
    "Coffee'n me is Aditya Tawde's blog about brewing better coffee, local AI and building software, written slowly to be read the same way.",
  author: {
    name: "Aditya Tawde",
    sameAs: ["https://github.com/adityatawde9699"],
  },
} as const;

/** Absolute URL helper. Pass a path like "/article/foo". */
export function absoluteUrl(path = ""): string {
  const base = siteConfig.url.replace(/\/$/, "");
  if (!path) return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * A tag page with fewer stories than this is thin: kept out of the sitemap and
 * marked noindex (links on it are still followed).
 */
export const MIN_TAG_POSTS_TO_INDEX = 2;
