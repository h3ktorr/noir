"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function getConversation(conversationId: string) {
  const { userId } = await auth();

  if (!userId || !conversationId) return null;

  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      participants: {
        some: { userId, archivedAt: null },
      },
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              img: true,
            },
          },
        },
      },
      messages: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
              img: true,
            },
          },
          replyTo: {
            include: {
              sender: {
                select: {
                  id: true,
                  username: true,
                  displayName: true,
                  img: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!conversation) return null;

  const otherParticipantIds = conversation.participants
    .map((participant) => participant.userId)
    .filter((participantId) => participantId !== userId);

  // Keep the existing block restriction for both direct and group chats.
  const block =
    otherParticipantIds.length > 0
      ? await prisma.block.findFirst({
          where: {
            OR: otherParticipantIds.flatMap((participantId) => [
              { blockerId: userId, blockedId: participantId },
              { blockerId: participantId, blockedId: userId },
            ]),
          },
          select: { id: true },
        })
      : null;

  let messageRestriction: "BLOCKED" | "MUTUAL_FOLLOW_REQUIRED" | null = null;

  if (block) {
    messageRestriction = "BLOCKED";
  } else if (!conversation.isGroup) {
    if (otherParticipantIds.length !== 1) {
      messageRestriction = "BLOCKED";
    } else {
      const recipientId = otherParticipantIds[0];

      const [currentUserFollowsRecipient, recipientFollowsCurrentUser] =
        await Promise.all([
          prisma.follow.findFirst({
            where: {
              followerId: userId,
              followingId: recipientId,
            },
            select: { id: true },
          }),
          prisma.follow.findFirst({
            where: {
              followerId: recipientId,
              followingId: userId,
            },
            select: { id: true },
          }),
        ]);

      if (!currentUserFollowsRecipient || !recipientFollowsCurrentUser) {
        messageRestriction = "MUTUAL_FOLLOW_REQUIRED";
      }
    }
  }

  return {
    id: conversation.id,
    isGroup: conversation.isGroup,
    name: conversation.name,
    img: conversation.img,
    createdById: conversation.createdById,
    currentUserId: userId,
    canSendMessage: messageRestriction === null,
    messageRestriction,
    participants: conversation.participants.map((participant) => ({
      ...participant.user,
      role: participant.role,
      lastReadAt: participant.lastReadAt,
    })),
    messages: conversation.messages.reverse(),
  };
}
