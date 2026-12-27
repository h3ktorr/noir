"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export const markNotificationAsRead = async (notificationId: string) => {
  const { userId } = await auth();
  if (!userId) return { success: false };

  try {
    const result = await prisma.notification.updateMany({
      where: {
        id: notificationId,
        recipientId: userId,
        read: false,
      },
      data: {
        read: true,
      },
    });

    return { success: true, updated: result.count > 0 };
  } catch (error) {
    console.error("Error marking notification as read:", error);
    return { success: false };
  }
};
