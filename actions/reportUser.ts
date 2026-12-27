"use server";

import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const reportSchema = z.object({
  targetUserId: z.string().min(1),
  reason: z.enum([
    "SPAM",
    "HARASSMENT",
    "IMPERSONATION",
    "INAPPROPRIATE",
    "OTHER",
  ]),
  description: z.string().max(1000).optional(),
});

// Report another user.
export async function reportUser(
  targetUserId: string,
  reason: string,
  description?: string,
) {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, message: "You must be logged in." };
  }

  if (userId === targetUserId) {
    return { success: false, message: "You cannot report yourself." };
  }

  const validation = reportSchema.safeParse({
    targetUserId,
    reason,
    description,
  });

  if (!validation.success) {
    return { success: false, message: "Invalid report details." };
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!targetUser) {
    return { success: false, message: "User not found." };
  }

  const existingReport = await prisma.report.findFirst({
    where: {
      reporterId: userId,
      reportedId: targetUserId,
    },
  });

  if (existingReport) {
    return {
      success: false,
      message: "You have already reported this user.",
    };
  }

  await prisma.report.create({
    data: {
      reporterId: userId,
      reportedId: targetUserId,
      reason: validation.data.reason,
      description: validation.data.description?.trim() || null,
    },
  });

  return { success: true, message: "Report submitted successfully." };
}
