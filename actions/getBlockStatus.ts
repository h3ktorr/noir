"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

// Check the blocking relationship between the current user and another user.
export async function getBlockStatus(targetUserId: string) {
  const { userId } = await auth();

  if (!userId || userId === targetUserId) {
    return {
      isBlockedByMe: false,
      hasBlockedMe: false,
    };
  }

  const [myBlock, theirBlock] = await Promise.all([
    prisma.block.findUnique({
      where: {
        blockerId_blockedId: {
          blockerId: userId,
          blockedId: targetUserId,
        },
      },
      select: { id: true },
    }),
    prisma.block.findUnique({
      where: {
        blockerId_blockedId: {
          blockerId: targetUserId,
          blockedId: userId,
        },
      },
      select: { id: true },
    }),
  ]);

  return {
    isBlockedByMe: !!myBlock,
    hasBlockedMe: !!theirBlock,
  };
}
