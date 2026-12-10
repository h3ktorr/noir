
"use client";

import { useState } from "react";
import Link from "next/link";
import ImageComp from "./ImageComp";
import StoryViewer from "./StoryViewer";
import { Plus, ShieldCheck } from "lucide-react";
import type { getStories } from "@/actions/getStories";
import CreateStory from "./CreateStory";

type StoriesData = Awaited<ReturnType<typeof getStories>>;

type StoriesClientProps = {
  users: StoriesData;
};

function getStoryThumbnailUrl(mediaUrl: string, mediaType: string) {
  const endpoint = process.env.NEXT_PUBLIC_URL_ENDPOINT?.replace(/\/$/, "");
  const path = mediaUrl.replace(/^\/+/, "");

  const videoUrl = `${endpoint}/${path}`;

  if (mediaType === "VIDEO") {
    return `${videoUrl}/ik-thumbnail.jpg?tr=so-1,w-400,h-600`;
  }

  return videoUrl;
}

export default function StoriesClient({ users }: StoriesClientProps) {
  const [activeUserIndex, setActiveUserIndex] = useState<number | null>(null);
  const [createStoryOpen, setCreateStoryOpen] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [viewerUsers, setViewerUsers] = useState<StoriesData | null>(null);
  const [viewedStoryIds, setViewedStoryIds] = useState<Set<number>>(
    () => new Set()
  );

  const sortedUsers = [...users].sort((a, b) => {
    const aHasUnviewed = a.stories.some(
      (story) =>
        story.views.length === 0 && !viewedStoryIds.has(story.id)
    );

    const bHasUnviewed = b.stories.some(
      (story) =>
        story.views.length === 0 && !viewedStoryIds.has(story.id)
    );

    if (aHasUnviewed !== bHasUnviewed) {
      return aHasUnviewed ? -1 : 1;
    }

    return 0;
  });

  const handleStoryViewed = (storyId: number) => {
    setViewedStoryIds((previous) => {
      const updated = new Set(previous);
      updated.add(storyId);
      return updated;
    });
  };

  const handleOpenStory = (userIndex: number) => {
    const profile = sortedUsers[userIndex];

    const firstUnviewedIndex = profile.stories.findIndex(
      (story) =>
        story.views.length === 0 && !viewedStoryIds.has(story.id)
    );

    setActiveStoryIndex(firstUnviewedIndex === -1 ? 0 : firstUnviewedIndex);
    setViewerUsers(sortedUsers);
    setActiveUserIndex(userIndex);
  };

  return (
    <>
      <div
        className="
          w-full min-w-0
          flex gap-3 sm:gap-4
          overflow-x-auto overflow-y-hidden
          px-3 sm:px-4
          pt-4 pb-6
          no-scrollbar
          border-b
        "
      >
        {/* CREATE STORY */}
        <button
          type="button"
          onClick={() => setCreateStoryOpen(true)}
          className="
            w-32 sm:w-36 md:w-44 lg:w-52
            h-44 sm:h-50 md:h-56 lg:h-64
            shrink-0
            rounded-2xl border
            flex flex-col items-center justify-center
            gap-3 sm:gap-4
          "
        >
          <Plus
            size={32}
            className="text-foreground sm:w-10 sm:h-10"
          />

          <p className="text-foreground text-base sm:text-lg md:text-2xl">
            Create Story
          </p>
        </button>

        {/* USER STORIES */}
        {sortedUsers.map((profile, index) => {
          const latestStory = profile.stories[profile.stories.length - 1];

          if (!latestStory) return null;

          const hasUnviewedStories = profile.stories.some(
            (story) =>
              story.views.length === 0 && !viewedStoryIds.has(story.id)
          );

          return (
            <div
              key={profile.id}
              role="button"
              tabIndex={0}
              onClick={() => handleOpenStory(index)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  handleOpenStory(index);
                }
              }}
              aria-label={`View ${profile.displayName || profile.username}'s stories`}
              className="
                relative shrink-0
                w-32 sm:w-36 md:w-44 lg:w-52
                h-44 sm:h-50 md:h-56 lg:h-64
                rounded-2xl p-1
                shadow-md overflow-hidden
                cursor-pointer
              "
            >
              <img
                src={getStoryThumbnailUrl(
                  latestStory.mediaUrl,
                  latestStory.mediaType
                )}
                alt=""
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover"
              />

              <div
                className={`absolute inset-0 pointer-events-none ${
                  hasUnviewedStories
                    ? "bg-linear-to-t from-black/70 via-black/30 to-transparent"
                    : "bg-black/45"
                }`}
              />

              <div className="
                relative h-full
                p-2 sm:p-3 md:p-4
                flex flex-col justify-between
                text-white pointer-events-none
              ">
                <Link
                  href={`/${profile.username}`}
                  onClick={(event) => event.stopPropagation()}
                  className="w-fit pointer-events-auto"
                  aria-label={`Visit ${profile.username}'s profile`}
                >
                  <ImageComp
                    src={profile.img || "/default-avatar.png"}
                    alt={`${profile.username}'s profile picture`}
                    w={65}
                    h={65}
                    className="
                      w-10 h-10
                      sm:w-12 sm:h-12
                      md:w-14 md:h-14
                      rounded-full border-2 border-white object-cover
                    "
                  />
                </Link>

                <Link
                  href={`/${profile.username}`}
                  onClick={(event) => event.stopPropagation()}
                  className="
                    flex items-center gap-1
                    text-sm sm:text-base md:text-lg
                    font-medium
                    min-w-0
                    pointer-events-auto
                  "
                >
                  <span className="truncate">
                    {profile.displayName || profile.username}
                  </span>

                  {profile.isOfficial && (
                    <ShieldCheck
                      size={16}
                      className="shrink-0"
                    />
                  )}
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* STORY VIEWER */}
      {activeUserIndex !== null && viewerUsers && (
        <StoryViewer
          users={viewerUsers}
          initialUserIndex={activeUserIndex}
          initialStoryIndex={activeStoryIndex}
          onClose={() => {
            setActiveUserIndex(null);
            setViewerUsers(null);
          }}
          onStoryViewed={handleStoryViewed}
        />
      )}

      {/* CREATE STORY MODAL */}
      {createStoryOpen && (
        <CreateStory onClose={() => setCreateStoryOpen(false)} />
      )}
    </>
  );
}
