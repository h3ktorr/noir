"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { getIO } from "@/lib/socket-server";

type GroupDetailsUpdates = {
  name?: string;
  img?: string | null;
};

export async function updateGroupDetails(
  conversationId: string,
  updates: GroupDetailsUpdates,
) {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  if (
    typeof conversationId !== "string" ||
    !conversationId.trim() ||
    !updates ||
    typeof updates !== "object"
  ) {
    return { success: false, error: "Invalid request." };
  }

  const hasName = Object.prototype.hasOwnProperty.call(updates, "name");
  const hasImage = Object.prototype.hasOwnProperty.call(updates, "img");

  if (!hasName && !hasImage) {
    return { success: false, error: "No changes were provided." };
  }

  const data: {
    name?: string;
    img?: string | null;
  } = {};

  if (hasName) {
    if (typeof updates.name !== "string") {
      return { success: false, error: "Invalid group name." };
    }

    const name = updates.name.trim();

    if (!name || name.length > 50) {
      return {
        success: false,
        error: "Group name must be between 1 and 50 characters.",
      };
    }

    data.name = name;
  }

  if (hasImage) {
    if (updates.img === null) {
      data.img = null;
    } else if (typeof updates.img === "string") {
      const imageUrl = updates.img.trim();

      try {
        const parsedUrl = new URL(imageUrl);
        const endpoint = process.env.NEXT_PUBLIC_URL_ENDPOINT;

        if (!endpoint) {
          throw new Error("ImageKit endpoint is not configured.");
        }

        const imageKitUrl = new URL(endpoint);
        const isValidImageExtension = /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(
          parsedUrl.pathname,
        );

        if (
          parsedUrl.protocol !== "https:" ||
          parsedUrl.origin !== imageKitUrl.origin ||
          imageUrl.length > 1000 ||
          !isValidImageExtension
        ) {
          return {
            success: false,
            error: "Invalid group picture URL.",
          };
        }

        data.img = imageUrl;
      } catch {
        return {
          success: false,
          error: "Invalid group picture URL.",
        };
      }
    } else {
      return {
        success: false,
        error: "Invalid group picture.",
      };
    }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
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
          participants: {
            where: {
              archivedAt: null,
            },
            select: {
              userId: true,
            },
          },
        },
      });

      if (!conversation) {
        return {
          success: false as const,
          error:
            "Group not found or you don't have permission to edit its details.",
        };
      }

      await tx.conversation.update({
        where: {
          id: conversationId,
        },
        data,
      });

      return {
        success: true as const,
        participantIds: conversation.participants.map(
          (participant) => participant.userId,
        ),
      };
    });

    if (!result.success) {
      return result;
    }

    const io = getIO();

    if (io) {
      io.to(`conversation:${conversationId}`).emit("group:details-updated", {
        conversationId,
      });

      for (const participantId of result.participantIds) {
        io.to(`user:${participantId}`).emit("inbox:update", {
          conversationId,
        });
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Update group details error:", error);

    return {
      success: false,
      error: "Something went wrong while updating the group.",
    };
  }
}
