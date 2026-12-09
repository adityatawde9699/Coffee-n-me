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
