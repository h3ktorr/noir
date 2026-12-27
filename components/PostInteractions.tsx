
"use client";

import { likePost } from "@/actions/likePost";
import { repostPost } from "@/actions/repostPost";
import { savePost } from "@/actions/savePost";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Repeat2,
} from "lucide-react";
import { useOptimistic, useState } from "react";

const PostInteractions = ({
  count,
  isLiked,
  isReposted,
  isSaved,
  comment,
  postId,
  username,
  userId,
}: {
  count: {
    likes: number;
    rePosts: number;
    comments: number;
  };
  isLiked: boolean;
  isReposted: boolean;
  isSaved: boolean;
  comment?: boolean;
  postId: number;
  username: string;
  userId: string;
}) => {
  const [state, setState] = useState({
    likes: count.likes ?? 0,
    isLiked,
    rePosts: count.rePosts ?? 0,
    isReposted,
    isSaved,
  });

  const likeAction = async () => {
    addOptimisticCount("like");

    await likePost(postId);

    setState((prev) => ({
      ...prev,
      likes: prev.isLiked ? prev.likes - 1 : prev.likes + 1,
      isLiked: !prev.isLiked,
    }));
  };

  const repostAction = async () => {
    addOptimisticCount("repost");

    await repostPost(postId);

    setState((prev) => ({
      ...prev,
      rePosts: prev.isReposted ? prev.rePosts - 1 : prev.rePosts + 1,
      isReposted: !prev.isReposted,
    }));
  };

  const saveAction = async () => {
    addOptimisticCount("save");

    await savePost(postId);

    setState((prev) => ({
      ...prev,
      isSaved: !prev.isSaved,
    }));
  };

  const [optimisticCount, addOptimisticCount] = useOptimistic(
    state,
    (prev, type: "like" | "repost" | "save") => {
      if (type === "like") {
        return {
          ...prev,
          likes: prev.isLiked ? prev.likes - 1 : prev.likes + 1,
          isLiked: !prev.isLiked,
        };
      }

      if (type === "repost") {
        return {
          ...prev,
          rePosts: prev.isReposted
            ? prev.rePosts - 1
            : prev.rePosts + 1,
          isReposted: !prev.isReposted,
        };
      }

      if (type === "save") {
        return {
          ...prev,
          isSaved: !prev.isSaved,
        };
      }

      return prev;
    }
  );

  return (
    <div
      className={`
        flex items-center
        w-full min-w-0
        pt-4 md:pt-8
        px-8 sm:px-4 md:px-0 justify-between
        ${
          comment
            ? "justify-between"
            : "justify-between md:justify-end md:gap-12"
        }
      `}
    >
      {/* LIKE */}
      <form
        action={likeAction}
        className="flex items-center gap-2"
      >
        <button type="submit" aria-label="Like post">
          <Heart
            className={`
              w-5 h-5 md:w-6 md:h-6
              cursor-pointer transition-colors
              hover:text-red-500
              ${
                optimisticCount.isLiked
                  ? "text-red-500 fill-red-500"
                  : "text-foreground"
              }
            `}
          />
        </button>

        <span className="text-sm text-foreground/70 tabular-nums">
          {optimisticCount.likes}
        </span>
      </form>

      {/* REPOST */}
      <form
        action={repostAction}
        className="flex items-center gap-2"
      >
        <button type="submit" aria-label="Repost">
          <Repeat2
            className={`
              w-5 h-5 md:w-6 md:h-6
              cursor-pointer transition-colors
              hover:text-green-500
              ${
                optimisticCount.isReposted
                  ? "text-green-500"
                  : "text-foreground"
              }
            `}
          />
        </button>

        <span className="text-sm text-foreground/70 tabular-nums">
          {optimisticCount.rePosts}
        </span>
      </form>

      {/* COMMENT */}
      <div className="flex items-center gap-2">
        <MessageCircle
          className="
            w-5 h-5 md:w-6 md:h-6
            text-foreground
            cursor-pointer
            hover:text-blue-500
          "
        />

        <span className="text-sm text-foreground/70 tabular-nums">
          {count.comments ?? 0}
        </span>
      </div>

      {/* SAVE */}
      <form action={saveAction}>
        <button type="submit" aria-label="Save post">
          <Bookmark
            className={`
              w-5 h-5 md:w-6 md:h-6
              cursor-pointer transition-colors
              ${
                optimisticCount.isSaved
                  ? "text-blue-500 fill-blue-500"
                  : "text-foreground"
              }
            `}
          />
        </button>
      </form>
    </div>
  );
};

export default PostInteractions;
