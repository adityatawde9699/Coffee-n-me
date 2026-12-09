import { describe, it, expect } from "vitest";
import { toJsonLd, websiteJsonLd, personJsonLd, WEBSITE_ID, AUTHOR_ID } from "@/lib/seo/json-ld";
import { siteConfig } from "@/lib/site";

describe("toJsonLd", () => {
  it("cannot close the surrounding script tag", () => {
    const out = toJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(out).not.toMatch(/<\/script/i);
  });

  it("round-trips to the same data", () => {
    const data = { name: "</script> & <b>", n: 1, list: ["a<b"] };
    expect(JSON.parse(toJsonLd(data))).toEqual(data);
  });

  it("escapes JS line separators", () => {
    const out = toJsonLd({ s: `a${String.fromCharCode(0x2028)}b${String.fromCharCode(0x2029)}c` });
    expect(out).toContain("\\u2028");
    expect(out).toContain("\\u2029");
    expect(JSON.parse(out).s).toHaveLength(5);
  });
});

describe("websiteJsonLd", () => {
  it("names the site and every spelling people search for", () => {
    const site = websiteJsonLd();
    expect(site["@type"]).toBe("WebSite");
    expect(site.name).toBe("Coffee'n me");
    expect(site.alternateName).toEqual(expect.arrayContaining(["coffeenme", "Coffee n me", "CoffeeNMe"]));
    expect(site.url).toBe(`${siteConfig.url.replace(/\/$/, "")}/`);
    expect(site["@id"]).toBe(WEBSITE_ID);
  });

  it("is published by the site's author", () => {
    expect(websiteJsonLd().publisher).toEqual(personJsonLd());
  });
});

describe("personJsonLd", () => {
  it("links the author to their profiles", () => {
    const person = personJsonLd();
    expect(person["@id"]).toBe(AUTHOR_ID);
    expect(person.name).toBe("Aditya Tawde");
    expect(person.sameAs).toContain("https://github.com/adityatawde9699");
  });
});
