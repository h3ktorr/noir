"use client";

import ImageComp from "@/components/ImageComp"
import {Post as PostType} from "@prisma/client";
import Post from "./Post";
import { useUser } from "@clerk/nextjs";
import { useActionState, useEffect, useState } from "react";
import { addComment } from "@/actions/addComment";

type CommentWithDetails = PostType & {
  user: { 
    displayName: string | null;
    username: string;
    img: string | null;
  };
  _count: {
    likes: number;
    rePosts: number;
    comments: number;
  };
  likes: {
    id: number;
  }[];
  rePosts: {
    id: number;
  }[];
  saves: {
    id: number;
  }[];
}

const Comments = ({ comments, postId, username }: { comments: CommentWithDetails[]; postId: number; username: string }) => {
  const { isLoaded, user, isSignedIn } = useUser();

  const [state, formAction, isPending] = useActionState(addComment, {success: false, error: false})

  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (state.success) {
      setShowSuccess(true);

      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [state.success]);

  return (
    <div className="mx-auto mt-2 sm:mt-4 w-full min-w-0 max-w-150">
     {isLoaded && isSignedIn && user && 
     <form action={formAction} className="w-full min-w-0 p-3 sm:p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden shrink-0">
            <ImageComp
              src={user.imageUrl}
              alt="User Avatar"
              w={48}
              h={48}
              className="rounded-full"
            />
          </div>

          <button
            disabled={isPending}
            className="
              py-2 px-4
              font-bold
              bg-white text-black
              rounded-full
              disabled:cursor-not-allowed
              disabled:bg-slate-200
            "
          >
            {isPending ? "Replying..." : "Reply"}
          </button>
        </div>

        <input type="number" hidden readOnly name="postId" value={postId} />
        <input type="text" hidden readOnly name="username" value={username} />

        <input
          type="text"
          name="desc"
          placeholder="Post your reply"
          className="
            w-full
            bg-background border border-foreground
            focus:outline-none focus:ring-2 focus:ring-primary
            p-2 px-4 text-base sm:text-lg
            rounded-full
          "
        />
      </form>}
    {state.error && (
        <span className="text-red-500 p-4">
          Something went wrong!
        </span>
      )}

      {showSuccess && (
        <span className="text-green-500 p-4">
          Reply posted successfully!
        </span>
      )}
     {
      comments.map((comment) => (
        <div key={comment.id} className="border-t border-gray-300 p-4">
          <Post comment={true} post={comment} />
        </div>
      ))
     }
    </div>
  )
}

export default Comments