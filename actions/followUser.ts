"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getIO } from "@/lib/socket-server";

export const followUser = async (targetUserId: string) => {
  const { userId } = await auth();

  if (!userId || userId === targetUserId) return;

  const recipient = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { username: true },
  });

  if (!recipient) return;

  const existingFollow = await prisma.follow.findFirst({
    where: {
      followerId: userId,
      followingId: targetUserId,
    },
  });

  // Unfollow
  if (existingFollow) {
    await prisma.follow.delete({
      where: {
        id: existingFollow.id,
      },
    });

    revalidatePath(`/${recipient.username}`);
    revalidatePath("/");

    return { success: true, message: "Unfollowed successfully." };
  }

  // Prevent following users when either person has blocked the other.
  const blockExists = await prisma.block.findFirst({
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
  });

  if (blockExists) {
    return {
      success: false,
      message: "You cannot follow this user.",
    };
  }

  const sender = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      username: true,
      img: true,
    },
  });

  if (!sender) return;

  // Create follow relationship and notification together.
  const notification = await prisma.$transaction(async (tx) => {
    await tx.follow.create({
      data: {
        followerId: userId,
        followingId: targetUserId,
      },
    });

    return tx.notification.create({
      data: {
        senderId: userId,
        recipientId: targetUserId,
        type: "FOLLOW",
        link: `/${sender.username}`,
      },
    });
  });

  // Send notification through Socket.IO.
  getIO()?.to(`user:${targetUserId}`).emit("getNotification", {
    id: notification.id,
    senderUsername: sender.username,
    senderImg: sender.img,
    type: "follow",
    link: notification.link,
    createdAt: notification.createdAt,
    read: notification.read,
  });

  revalidatePath(`/${recipient.username}`);
  revalidatePath("/");

  return { success: true, message: "Followed successfully." };
};
