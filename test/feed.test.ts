import { describe, it, expect, vi, beforeEach } from "vitest";

const getPublishedPosts = vi.fn();
vi.mock("@/lib/db/queries/post", () => ({ getPublishedPosts: (...a: unknown[]) => getPublishedPosts(...a) }));

import { GET } from "@/app/feed.xml/route";
import { absoluteUrl } from "@/lib/site";

const post = (over: Record<string, unknown> = {}) => ({
  title: "Arabica vs Robusta",
  slug: "arabica-vs-robusta",
  excerpt: "Two species, two cups.",
  publishedAt: new Date("2026-06-12T18:30:00Z"),
  updatedAt: new Date("2026-12-09T12:00:00Z"),
  category: { name: "Casual" },
  author: { name: "Aditya Tawde" },
  ...over,
});

describe("GET /feed.xml", () => {
  beforeEach(() => getPublishedPosts.mockReset());

  it("serves RSS with one item per published post", async () => {
    getPublishedPosts.mockResolvedValue({ posts: [post(), post({ slug: "b", title: "B" })] });
    const res = await GET();
    const xml = await res.text();
    expect(res.headers.get("Content-Type")).toContain("application/rss+xml");
    expect(xml).toContain('<rss version="2.0"');
    expect(xml.match(/<item>/g)).toHaveLength(2);
    expect(xml).toContain(`<link>${absoluteUrl("/article/arabica-vs-robusta")}</link>`);
    expect(xml).toContain("<pubDate>Fri, 12 Jun 2026 18:30:00 GMT</pubDate>");
    expect(getPublishedPosts).toHaveBeenCalledWith({ page: 1, perPage: 30 });
  });

  it("escapes markup in titles and excerpts", async () => {
    getPublishedPosts.mockResolvedValue({
      posts: [post({ title: "Tips & <tricks>", excerpt: 'Say "hi" </description>' })],
    });
    const xml = await (await GET()).text();
    expect(xml).toContain("<title>Tips &amp; &lt;tricks&gt;</title>");
    expect(xml).not.toContain("</description></description>");
  });

  it("falls back to the update date and skips missing fields", async () => {
    getPublishedPosts.mockResolvedValue({
      posts: [post({ publishedAt: null, excerpt: null, category: null, author: { name: null } })],
    });
    const xml = await (await GET()).text();
    expect(xml).toContain("<pubDate>Wed, 09 Dec 2026 12:00:00 GMT</pubDate>");
    expect(xml).not.toContain("<description>Two");
    expect(xml).not.toContain("<category>");
    expect(xml).not.toContain("<dc:creator>");
  });
});
