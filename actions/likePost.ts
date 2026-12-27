"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { getIO } from "@/lib/socket-server";
import { hasBlockBetweenUsers } from "@/actions/helpers/hasBlockBetweenUsers";

export const likePost = async (postId: number) => {
  const { userId } = await auth();
  if (!userId) return;

  const existingLike = await prisma.like.findUnique({
    where: {
      userId_postId: {
        userId,
        postId,
      },
    },
  });

  // Unlike: remove the like and do not create a notification
  if (existingLike) {
    await prisma.like.delete({
      where: {
        id: existingLike.id,
      },
    });

    return;
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      userId: true,
      user: {
        select: {
          username: true,
        },
      },
    },
  });

  if (!post) return;

  const isBlocked = await hasBlockBetweenUsers(userId, post.userId);

  if (isBlocked) return;

  const sender = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      username: true,
      img: true,
    },
  });

  if (!sender) return;

  // Create the like and notification together
  const notification = await prisma.$transaction(async (tx) => {
    await tx.like.create({
      data: {
        userId,
        postId,
      },
    });

    // Do not notify someone when they like their own post
    if (post.userId === userId) return null;

    return tx.notification.create({
      data: {
        senderId: userId,
        recipientId: post.userId,
        type: "LIKE",
        link: `/${post.user.username}/status/${postId}`,
        postId,
      },
    });
  });

  // Send the notification to the recipient's Socket.IO room
  if (notification) {
    getIO()?.to(`user:${post.userId}`).emit("getNotification", {
      id: notification.id,
      senderUsername: sender.username,
      senderImg: sender.img,
      type: "like",
      link: notification.link,
      createdAt: notification.createdAt,
      read: notification.read,
    });
  }
};
