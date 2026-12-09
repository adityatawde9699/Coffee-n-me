import { getPublishedPosts } from "@/lib/db/queries/post";
import { absoluteUrl, siteConfig } from "@/lib/site";

export const revalidate = 300;

const FEED_SIZE = 30;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** RSS 2.0 feed of the latest published stories, for feed readers and crawlers. */
export async function GET() {
  const { posts } = await getPublishedPosts({ page: 1, perPage: FEED_SIZE });

  const items = posts
    .map((post) => {
      const url = absoluteUrl(`/article/${post.slug}`);
      const date = post.publishedAt ?? post.updatedAt;
      return [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <pubDate>${date.toUTCString()}</pubDate>`,
        post.excerpt ? `      <description>${escapeXml(post.excerpt)}</description>` : "",
        post.category ? `      <category>${escapeXml(post.category.name)}</category>` : "",
        post.author?.name ? `      <dc:creator>${escapeXml(post.author.name)}</dc:creator>` : "",
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(siteConfig.name)}</title>
    <link>${absoluteUrl("/")}</link>
    <description>${escapeXml(siteConfig.description)}</description>
    <language>en</language>
    <atom:link href="${absoluteUrl("/feed.xml")}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
