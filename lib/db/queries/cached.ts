import { unstable_cache } from "next/cache";
import { reportServerError } from "@/lib/monitoring/server";

/**
 * unstable_cache with a fallback that is NOT cached.
 *
 * The query itself runs inside the cache and is allowed to throw; a throw is
 * never stored, so a database blip can't pin an empty page (or a 404 for a
 * real article) in the data cache until it revalidates. The wrapper catches
 * outside the cache, reports the error (lib/monitoring/server.ts), and returns the fallback for this
 * request only — which also keeps builds without a database working.
 */
export function cachedQuery<A extends unknown[], R>(
  query: (...args: A) => Promise<R>,
  keyParts: string[],
  options: { tags: string[]; revalidate: number },
  fallback: () => NoInfer<R>,
): (...args: A) => Promise<R> {
  const cached = unstable_cache(query, keyParts, options);
  return async (...args: A) => {
    try {
      return await cached(...args);
    } catch (error) {
      reportServerError(error, { query: keyParts[0] });
      return fallback();
    }
  };
}
