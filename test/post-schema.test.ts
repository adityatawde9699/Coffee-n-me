import { describe, it, expect } from "vitest";
import { postUpdateSchema, tagIdsSchema } from "@/lib/validation/post";

describe("postUpdateSchema", () => {
  it("does not add fields the caller did not send", () => {
    // Regression: a `featured` default used to be written on every save,
    // un-featuring posts.
    expect(postUpdateSchema.parse({ title: "Hello" })).toEqual({ title: "Hello" });
  });

  it("rejects `featured` — only admins change it, via setPostFeatured", () => {
    expect(postUpdateSchema.safeParse({ featured: true }).success).toBe(false);
  });

  it("coerces empty optional fields to null", () => {
    expect(postUpdateSchema.parse({ excerpt: "", categoryId: "", mainImage: "" })).toEqual({
      excerpt: null,
      categoryId: null,
      mainImage: null,
    });
  });

  it("accepts Cloudinary cover images only", () => {
    const ok = "https://res.cloudinary.com/demo/image/upload/v1/coffeenme/cup.jpg";
    expect(postUpdateSchema.safeParse({ mainImage: ok }).success).toBe(true);
    for (const bad of [
      "javascript:alert(1)",
      "http://res.cloudinary.com/demo/x.jpg",
      "https://evil.example/x.png",
      "https://res.cloudinary.com.evil.example/x.png",
    ]) {
      expect(postUpdateSchema.safeParse({ mainImage: bad }).success, bad).toBe(false);
    }
  });

  it("validates slug format", () => {
    expect(postUpdateSchema.safeParse({ slug: "good-slug-2" }).success).toBe(true);
    expect(postUpdateSchema.safeParse({ slug: "Bad Slug" }).success).toBe(false);
  });
});

describe("tagIdsSchema", () => {
  it("accepts uuids and rejects anything else", () => {
    expect(tagIdsSchema.safeParse(["3c127fd0-1e51-44e7-b0cf-396772aaa1e6"]).success).toBe(true);
    expect(tagIdsSchema.safeParse(["not-a-uuid"]).success).toBe(false);
  });

  it("caps the number of tags", () => {
    const many = Array.from({ length: 21 }, () => "3c127fd0-1e51-44e7-b0cf-396772aaa1e6");
    expect(tagIdsSchema.safeParse(many).success).toBe(false);
  });
});
