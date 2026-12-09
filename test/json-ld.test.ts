import { describe, it, expect } from "vitest";
import { toJsonLd } from "@/lib/seo/json-ld";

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
