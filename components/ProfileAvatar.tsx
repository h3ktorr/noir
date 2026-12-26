
"use client";

import { useEffect, useState } from "react";
import ImageComp from "@/components/ImageComp";
import StoryViewer from "@/components/StoryViewer";
import { getStories } from "@/actions/getStories";

type StoriesData = Awaited<ReturnType<typeof getStories>>;

type ProfileAvatarProps = {
  users: StoriesData;
  profileUserId: string;
  image: string;
  displayName: string | null;
};

export default function ProfileAvatar({
  users,
  profileUserId,
  image,
  displayName,
}: ProfileAvatarProps) {
  const [activeUserIndex, setActiveUserIndex] = useState<number | null>(null);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const [viewedStoryIds, setViewedStoryIds] = useState<Set<number>>(
    () => new Set()
  );

  const profileUserIndex = users.findIndex(
    (user) => user.id === profileUserId
  );

  const profileStories =
    profileUserIndex !== -1 ? users[profileUserIndex].stories : [];

  const hasStories = profileStories.length > 0;

  const closeStoryViewer = () => {
    setActiveUserIndex(null);
  };

  const handleAvatarClick = () => {
    if (!hasStories || profileUserIndex === -1) {
      setIsImageOpen(true);
      return;
    }

    const firstUnviewedIndex = profileStories.findIndex(
      (story) =>
        story.views.length === 0 && !viewedStoryIds.has(story.id)
    );

    setActiveStoryIndex(firstUnviewedIndex === -1 ? 0 : firstUnviewedIndex);
    setActiveUserIndex(profileUserIndex);
  };

  const handleStoryViewed = (storyId: number) => {
    setViewedStoryIds((previous) => {
      const updated = new Set(previous);
      updated.add(storyId);
      return updated;
    });
  };

  useEffect(() => {
    if (!isImageOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsImageOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isImageOpen]);

  return (
    <>
      <button
        type="button"
        onClick={handleAvatarClick}
        aria-label={
          hasStories
            ? `View ${displayName}'s story`
            : `View ${displayName}'s profile picture`
        }
        className="absolute -bottom-11 left-4 z-10 h-20 w-20 rounded-full sm:-bottom-14 sm:left-6 sm:h-28 sm:w-28"
      >
        {hasStories ? (
          <span className="block h-full w-full rounded-full bg-linear-to-tr from-yellow-400 via-pink-500 to-purple-600 p-0.75">
            <span className="block h-full w-full rounded-full border-[3px] border-white bg-white">
              <ImageComp
                src={image}
                alt="Avatar"
                w={112}
                h={112}
                className="h-full w-full rounded-full object-cover"
              />
            </span>
          </span>
        ) : (
          <span className="block h-full w-full overflow-hidden rounded-full bg-gray-300">
            <ImageComp
              src={image}
              alt="Avatar"
              w={112}
              h={112}
              className="h-full w-full rounded-full object-cover"
            />
          </span>
        )}
      </button>

      {activeUserIndex !== null && (
        <StoryViewer
          users={users}
          initialUserIndex={activeUserIndex}
          initialStoryIndex={activeStoryIndex}
          onClose={closeStoryViewer}
          onStoryViewed={handleStoryViewed}
          singleUserOnly={true}
        />
      )}

      {isImageOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setIsImageOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${displayName}'s profile picture`}
        >
          <button
            type="button"
            onClick={() => setIsImageOpen(false)}
            aria-label="Close profile picture"
            className="absolute right-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/20"
          >
            ×
          </button>

          <div
            className="flex max-h-[90vh] max-w-[90vw] items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <ImageComp
              src={image}
              alt={`${displayName}'s profile picture`}
              w={1200}
              h={1200}
              className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
