"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { getIO } from "@/lib/socket-server";

export async function removeGroupMember(
  conversationId: string,
  memberId: string,
) {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  if (
    typeof conversationId !== "string" ||
    !conversationId.trim() ||
    typeof memberId !== "string" ||
    !memberId.trim()
  ) {
    return { success: false, error: "Invalid request." };
  }

  if (memberId === userId) {
    return {
      success: false,
      error: "You cannot remove yourself from the group.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Only an active group admin can remove members.
      const conversation = await tx.conversation.findFirst({
        where: {
          id: conversationId,
          isGroup: true,
          participants: {
            some: {
              userId,
              role: "ADMIN",
              archivedAt: null,
            },
          },
        },
        select: {
          id: true,
        },
      });

      if (!conversation) {
        return {
          success: false as const,
          error:
            "Group not found or you don't have permission to remove members.",
        };
      }

      // The target must be an active regular member.
      const targetParticipant = await tx.conversationParticipant.findFirst({
        where: {
          conversationId,
          userId: memberId,
          archivedAt: null,
        },
        select: {
          role: true,
        },
      });

      if (!targetParticipant) {
        return {
          success: false as const,
          error: "This user is not an active member of the group.",
        };
      }

      if (targetParticipant.role === "ADMIN") {
        return {
          success: false as const,
          error: "You cannot remove another group admin.",
        };
      }

      // Delete only the participation record.
      // The conversation and its messages remain untouched.
      const deletion = await tx.conversationParticipant.deleteMany({
        where: {
          conversationId,
          userId: memberId,
          role: "MEMBER",
          archivedAt: null,
        },
      });

      if (deletion.count === 0) {
        return {
          success: false as const,
          error: "This member could not be removed.",
        };
      }

      return {
        success: true as const,
        removedUserId: memberId,
      };
    });

    if (!result.success) {
      return result;
    }

    // Emit realtime events after the database transaction commits.
    const io = getIO();

    if (io) {
      const conversationRoom = `conversation:${conversationId}`;
      const userRoom = `user:${result.removedUserId}`;

      // Update the group details for its remaining members.
      io.to(conversationRoom).emit("group:members-updated", {
        conversationId,
      });

      // Notify the removed member's open client.
      io.to(userRoom).emit("group:member-removed", {
        conversationId,
      });

      // Remove all of the user's connected sockets from this group room.
      io.in(userRoom).socketsLeave(conversationRoom);

      // Refresh the removed member's inbox.
      io.to(userRoom).emit("inbox:update");
    }

    return { success: true };
  } catch (error) {
    console.error("Remove group member error:", error);

    return {
      success: false,
      error: "Something went wrong while removing the group member.",
    };
  }
}
