"use server";

import { auth } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";

export async function getOrCreateConversation(targetUserId: string) {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  if (!targetUserId || targetUserId === userId) {
    return { success: false, error: "Invalid recipient" };
  }

  const recipient = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!recipient) {
    return { success: false, error: "User not found" };
  }

  // Prevent conversations between users who have blocked each other.
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: userId, blockedId: targetUserId },
        { blockerId: targetUserId, blockedId: userId },
      ],
    },
    select: { id: true },
  });

  if (block) {
    return { success: false, error: "Messaging is unavailable" };
  }

  // Both users must follow each other to open a direct conversation.
  const [currentUserFollowsRecipient, recipientFollowsCurrentUser] =
    await Promise.all([
      prisma.follow.findFirst({
        where: {
          followerId: userId,
          followingId: targetUserId,
        },
        select: { id: true },
      }),
      prisma.follow.findFirst({
        where: {
          followerId: targetUserId,
          followingId: userId,
        },
        select: { id: true },
      }),
    ]);

  if (!currentUserFollowsRecipient || !recipientFollowsCurrentUser) {
    return {
      success: false,
      error: "You can only message users who follow you back.",
    };
  }

  const directKey = [userId, targetUserId].sort().join(":");

  const existingConversation = await prisma.conversation.findUnique({
    where: { directKey },
    select: {
      id: true,
      participants: {
        where: { userId },
        select: { id: true, archivedAt: true },
      },
    },
  });

  if (existingConversation) {
    if (existingConversation.participants[0]?.archivedAt) {
      await prisma.conversationParticipant.updateMany({
        where: {
          conversationId: existingConversation.id,
          userId,
        },
        data: { archivedAt: null },
      });
    }

    return {
      success: true,
      conversationId: existingConversation.id,
    };
  }

  try {
    const conversation = await prisma.conversation.create({
      data: {
        directKey,
        createdById: userId,
        participants: {
          create: [{ userId }, { userId: targetUserId }],
        },
      },
      select: { id: true },
    });

    return {
      success: true,
      conversationId: conversation.id,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const conversation = await prisma.conversation.findUnique({
        where: { directKey },
        select: { id: true },
      });

      if (conversation) {
        return {
          success: true,
          conversationId: conversation.id,
        };
      }
    }

    throw error;
  }
}
