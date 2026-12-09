import { z } from "zod";

// Helper: coerce empty string OR null → null before further validation.
// Used for all optional fields that come from HTML form selects/inputs
// which send "" when nothing is selected instead of null.
const nullish = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === "" || val === null ? null : val), schema.nullable().optional());

/** Hosts next/image is configured for (next.config.ts → images.remotePatterns). */
const IMAGE_HOSTS = new Set(["res.cloudinary.com"]);

const coverImageUrl = z
  .string()
  .url()
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && IMAGE_HOSTS.has(url.hostname);
    } catch {
      return false;
    }
  }, "Cover image must be an uploaded image");

// Fields an author edits in the editor. No defaults here on purpose: this
// schema is used for partial updates, and a default would silently write
// that value on every save.
const editableFields = {
  title: z.string().min(1, "Title is required").max(100),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Invalid slug format"),
  content: z.string().min(1, "Content is required").max(200_000, "Content is too long"),
  // excerpt: null from the DB becomes "" in state, but null can also arrive directly.
  excerpt: nullish(z.string().max(500, "Excerpt must be 500 characters or fewer")),
  categoryId: nullish(z.string().uuid()),
  mainImage: nullish(coverImageUrl),
};

/**
 * What updatePost accepts. `featured` is deliberately absent — only admins may
 * change it, through setPostFeatured. `.strict()` rejects unknown keys instead
 * of silently dropping them, so a client sending `featured` gets an error.
 */
export const postUpdateSchema = z.object(editableFields).partial().strict();

export type PostUpdateInput = z.infer<typeof postUpdateSchema>;

export const tagIdsSchema = z.array(z.string().uuid()).max(20, "A story can have at most 20 tags");
