"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { hasBlockBetweenUsers } from "@/actions/helpers/hasBlockBetweenUsers";

export const savePost = async (postId: number) => {
  const { userId } = await auth();
  if (!userId) return;

  const existingSavedPost = await prisma.savedPosts.findFirst({
    where: {
      userId,
      postId,
    },
  });

  // Unsave: allow users to remove existing saves.
  if (existingSavedPost) {
    await prisma.savedPosts.delete({
      where: {
        id: existingSavedPost.id,
      },
    });

    return;
  }

  // Get the original post owner.
  const post = await prisma.post.findUnique({
    where: {
      id: postId,
    },
    select: {
      userId: true,
    },
  });

  if (!post) return;

  // Prevent saving posts when either user has blocked the other.
  const isBlocked = await hasBlockBetweenUsers(userId, post.userId);

  if (isBlocked) return;

  await prisma.savedPosts.create({
    data: {
      userId,
      postId,
    },
  });
};
