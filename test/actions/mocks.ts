import { vi } from "vitest";

type Role = "READER" | "WRITER" | "ADMIN";

/** A signed-in session for `auth()` to return, or null for signed out. */
export function session(role: Role, id = `user-${role.toLowerCase()}`) {
  return { user: { id, role, name: "Test", email: null, image: null }, expires: "2099-01-01" };
}

/** Prisma methods the actions call, as spies. */
export const db = {
  post: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
  },
  category: { findFirst: vi.fn(), create: vi.fn(), delete: vi.fn() },
  tag: { findFirst: vi.fn(), create: vi.fn(), delete: vi.fn() },
  user: { update: vi.fn() },
  subscriber: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    count: vi.fn(),
  },
};

export function resetDb() {
  for (const model of Object.values(db)) {
    for (const fn of Object.values(model)) fn.mockReset();
  }
}
