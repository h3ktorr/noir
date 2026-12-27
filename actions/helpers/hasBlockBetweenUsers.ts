import prisma from "@/lib/prisma";

export const hasBlockBetweenUsers = async (
  userId: string,
  targetUserId: string,
) => {
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        {
          blockerId: userId,
          blockedId: targetUserId,
        },
        {
          blockerId: targetUserId,
          blockedId: userId,
        },
      ],
    },
    select: {
      id: true,
    },
  });

  return !!block;
};
