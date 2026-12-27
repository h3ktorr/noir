"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { getIO } from "@/lib/socket-server";
import { hasBlockBetweenUsers } from "@/actions/helpers/hasBlockBetweenUsers";

export const repostPost = async (postId: number) => {
  const { userId } = await auth();
  if (!userId) return;

  // Check whether this user has already reposted this post
  const existingRepost = await prisma.post.findFirst({
    where: {
      userId,
      rePostId: postId,
    },
  });

  // Undo repost: delete it without sending a notification
  if (existingRepost) {
    await prisma.post.delete({
      where: {
        id: existingRepost.id,
      },
    });

    return;
  }

  // Get the original post owner's information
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

  // Get the person doing the repost
  const sender = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      username: true,
      img: true,
    },
  });

  if (!sender) return;

  // Create the repost and notification together
  const notification = await prisma.$transaction(async (tx) => {
    await tx.post.create({
      data: {
        userId,
        rePostId: postId,
      },
    });

    // Don't notify someone when they repost their own post
    if (post.userId === userId) return null;

    return tx.notification.create({
      data: {
        senderId: userId,
        recipientId: post.userId,
        type: "REPOST",
        link: `/${post.user.username}/status/${postId}`,
        postId,
      },
    });
  });

  // Send the notification to the original author's Socket.IO room
  if (notification) {
    getIO()?.to(`user:${post.userId}`).emit("getNotification", {
      id: notification.id,
      senderUsername: sender.username,
      senderImg: sender.img,
      type: "rePost",
      link: notification.link,
      createdAt: notification.createdAt,
      read: notification.read,
    });
  }
};
