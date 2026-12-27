"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";

// Block another user and remove any existing follow relationships.
export async function blockUser(targetUserId: string) {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, message: "You must be logged in." };
  }

  if (userId === targetUserId) {
    return { success: false, message: "You cannot block yourself." };
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { username: true },
  });

  if (!targetUser) {
    return { success: false, message: "User not found." };
  }

  const existingBlock = await prisma.block.findUnique({
    where: {
      blockerId_blockedId: {
        blockerId: userId,
        blockedId: targetUserId,
      },
    },
  });

  if (existingBlock) {
    return { success: true, message: "User is already blocked." };
  }

  await prisma.$transaction([
    prisma.block.create({
      data: {
        blockerId: userId,
        blockedId: targetUserId,
      },
    }),
    prisma.follow.deleteMany({
      where: {
        OR: [
          { followerId: userId, followingId: targetUserId },
          { followerId: targetUserId, followingId: userId },
        ],
      },
    }),
  ]);

  revalidatePath("/");
  revalidatePath(`/${targetUser.username}`);

  return { success: true, message: "User blocked successfully." };
}
