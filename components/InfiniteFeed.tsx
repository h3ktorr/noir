
"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import InfiniteScroll from "react-infinite-scroll-component";
import Post from "./Post";

const fetchPosts = async (pageParam: number, userProfileId?: string) => {
  const params = new URLSearchParams({
    cursor: String(pageParam),
  });

  if (userProfileId) {
    params.set("user", userProfileId);
  }

  const res = await fetch(`/api/posts?${params.toString()}`);

  if (!res.ok) {
    throw new Error("Network response was not ok");
  }

  return res.json();
};

const InfiniteFeed = ({
  userProfileId,
}: {
  userProfileId?: string;
}) => {
  const {
    data,
    error,
    status,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ["posts", userProfileId ?? "home"],
    queryFn: ({ pageParam = 2 }) =>
      fetchPosts(pageParam, userProfileId),
    initialPageParam: 2,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.hasMore ? allPages.length + 2 : undefined;
    },
  });

  if (error) {
    return (
      <div className="w-full min-w-0 px-4 py-6 text-center text-sm text-red-500">
        Error: {error.message}
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div className="w-full py-6 text-center text-sm text-foreground/60">
        Loading...
      </div>
    );
  }

  const allPosts = data?.pages.flatMap((page) => page.post) || [];

  return (
    <div className="w-full min-w-0">
      <InfiniteScroll
        dataLength={allPosts.length}
        next={fetchNextPage}
        hasMore={hasNextPage}
        loader={
          <div className="py-6 text-center text-sm text-foreground/60">
            Loading...
          </div>
        }
        endMessage={
          <div className="py-6 text-center text-sm text-foreground/60">
            All posts loaded
          </div>
        }
        className="w-full min-w-0"
      >
        {allPosts.map((post) => (
          <Post
            key={post.id}
            post={post}
            fullWidth={!!userProfileId}
          />
        ))}
      </InfiniteScroll>
    </div>
  );
};

export default InfiniteFeed;
