import { DefaultSession } from "next-auth"

type Role = "READER" | "WRITER" | "ADMIN"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: Role
    } & DefaultSession["user"]
  }

  interface User {
    role: Role
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string
    role?: Role
    /** Epoch ms of the last role read from the database (see lib/auth/auth.ts). */
    roleCheckedAt?: number
  }
}
