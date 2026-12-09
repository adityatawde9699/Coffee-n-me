import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import prisma from "@/lib/db/prisma";
import { authConfig } from "./auth.config";

/**
 * How long a role read from the database is trusted before re-checking.
 * Sessions are JWTs, so without this a role change (promotion or demotion)
 * would only apply after the user signed in again — up to 30 days later.
 */
const ROLE_TTL_MS = 60_000;

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  callbacks: {
    ...authConfig.callbacks,
    // Node-runtime only: middleware uses the edge-safe authConfig, which just
    // needs to know someone is signed in. Every page, action and API route
    // that checks a role goes through this auth() and gets a fresh role.
    async jwt(params) {
      const token = await authConfig.callbacks.jwt(params);
      if (params.user || !token.sub) return token;

      const stale = !token.roleCheckedAt || Date.now() - token.roleCheckedAt > ROLE_TTL_MS;
      if (!stale) return token;

      const dbUser = await prisma.user.findUnique({
        where: { id: token.sub },
        select: { role: true },
      });
      // Deleted user: end the session.
      if (!dbUser) return null;

      token.role = dbUser.role;
      token.roleCheckedAt = Date.now();
      return token;
    },
  },
});
