"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";

// Unblock a user.
export async function unblockUser(targetUserId: string) {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, message: "You must be logged in." };
  }

  if (userId === targetUserId) {
    return { success: false, message: "Invalid user." };
  }

  await prisma.block.deleteMany({
    where: {
      blockerId: userId,
      blockedId: targetUserId,
    },
  });

  revalidatePath("/");

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { username: true },
  });

  if (targetUser) {
    revalidatePath(`/${targetUser.username}`);
  }

  return { success: true, message: "User unblocked successfully." };
}
