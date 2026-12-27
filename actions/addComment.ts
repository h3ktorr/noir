"use server";

import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { getIO } from "@/lib/socket-server";
import { hasBlockBetweenUsers } from "@/actions/helpers/hasBlockBetweenUsers";

export const addComment = async (
  prevState: { success: boolean; error: boolean },
  formData: FormData,
) => {
  const { userId } = await auth();
  if (!userId) return { success: false, error: true };

  const desc = formData.get("desc");
  const postId = formData.get("postId");

  const Comment = z.object({
    parentPostId: z.number().int().positive(),
    desc: z.string().min(1).max(255),
  });

  const validatedFields = Comment.safeParse({
    parentPostId: Number(postId),
    desc,
  });

  if (!validatedFields.success) {
    return { success: false, error: true };
  }

  try {
    // Get the original post and its owner's information
    const parentPost = await prisma.post.findUnique({
      where: {
        id: validatedFields.data.parentPostId,
      },
      select: {
        userId: true,
        user: {
          select: {
            username: true,
          },
        },
      },
    });

    if (!parentPost) {
      return { success: false, error: true };
    }

    // Prevent commenting when either user has blocked the other.
    const isBlocked = await hasBlockBetweenUsers(userId, parentPost.userId);

    if (isBlocked) {
      return { success: false, error: true };
    }

    // Get the person commenting
    const sender = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        username: true,
        img: true,
      },
    });

    if (!sender) {
      return { success: false, error: true };
    }

    // Create the comment and notification together
    const notification = await prisma.$transaction(async (tx) => {
      await tx.post.create({
        data: {
          ...validatedFields.data,
          userId,
        },
      });

      // Don't notify someone when they comment on their own post
      if (parentPost.userId === userId) return null;

      return tx.notification.create({
        data: {
          senderId: userId,
          recipientId: parentPost.userId,
          type: "COMMENT",
          link: `/${parentPost.user.username}/status/${validatedFields.data.parentPostId}`,
          postId: validatedFields.data.parentPostId,
        },
      });
    });

    // Send the notification to the original author's Socket.IO room
    if (notification) {
      getIO()?.to(`user:${parentPost.userId}`).emit("getNotification", {
        id: notification.id,
        senderUsername: sender.username,
        senderImg: sender.img,
        type: "comment",
        link: notification.link,
        createdAt: notification.createdAt,
        read: notification.read,
      });
    }

    revalidatePath(
      `/${parentPost.user.username}/status/${validatedFields.data.parentPostId}`,
    );

    return { success: true, error: false };
  } catch (error) {
    console.error("Error adding comment:", error);
    return { success: false, error: true };
  }
};
