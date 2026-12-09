import { absoluteUrl, siteConfig } from "@/lib/site";

/**
 * Serialize structured data for a <script type="application/ld+json"> tag.
 *
 * JSON.stringify does not escape "<", so a value such as a user's display name
 * containing "</script>" would close the tag and let the rest run as HTML.
 * Escaping "<" (and the line separators JS treats as newlines) keeps every
 * value inside the JSON string.
 */
const LINE_SEPARATOR = String.fromCharCode(0x2028);
const PARAGRAPH_SEPARATOR = String.fromCharCode(0x2029);

export function toJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .split(LINE_SEPARATOR)
    .join("\\u2028")
    .split(PARAGRAPH_SEPARATOR)
    .join("\\u2029");
}

/** Stable ids so the WebSite, its publisher and articles reference one entity each. */
export const WEBSITE_ID = `${absoluteUrl("/")}#website`;
export const AUTHOR_ID = `${absoluteUrl("/about")}#author`;

/** Square raster logo; Google wants a crawlable image, not an inline SVG. */
export const LOGO_URL = absoluteUrl("/apple-icon.png");

/** The site owner, referenced as author and publisher. */
export function personJsonLd() {
  return {
    "@type": "Person",
    "@id": AUTHOR_ID,
    name: siteConfig.author.name,
    url: absoluteUrl("/about"),
    sameAs: [...siteConfig.author.sameAs],
  };
}

/**
 * The WebSite entity. `name` and `alternateName` are what search engines use
 * for the site name shown in results and for matching searches of the brand.
 */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: siteConfig.name,
    alternateName: [...siteConfig.alternateNames],
    url: absoluteUrl("/"),
    description: siteConfig.description,
    inLanguage: "en",
    publisher: personJsonLd(),
  };
}
