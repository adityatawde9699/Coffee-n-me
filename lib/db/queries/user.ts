import prisma from "@/lib/db/prisma";
import { cachedQuery } from "./cached";

export const getUserById = cachedQuery(
  async (id: string) => {
    return await prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, image: true },
    });
  },
  ["user-by-id"],
  { tags: ["users"], revalidate: 600 },
  () => null,
);
