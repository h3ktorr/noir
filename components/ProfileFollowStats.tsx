
"use client";

import { useState } from "react";
import FollowList from "@/components/FollowList";

const ProfileFollowStats = ({
  username,
  followersCount,
  followingCount,
}: {
  username: string;
  followersCount: number;
  followingCount: number;
}) => {
  const [activeList, setActiveList] = useState<
    "followers" | "following" | null
  >(null);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm sm:gap-x-8">
        <button
          type="button"
          onClick={() => setActiveList("followers")}
          className="flex min-h-9 items-center gap-1.5 transition hover:opacity-70"
        >
          <span className="font-semibold">{followersCount}</span>
          <span className="text-foreground/60">Followers</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveList("following")}
          className="flex min-h-9 items-center gap-1.5 transition hover:opacity-70"
        >
          <span className="font-semibold">{followingCount}</span>
          <span className="text-foreground/60">Following</span>
        </button>
      </div>

      {activeList && (
        <FollowList
          userId={username}
          initialType={activeList}
          onClose={() => setActiveList(null)}
        />
      )}
    </>
  );
};

export default ProfileFollowStats;
