
"use client";

import { recordStoryView } from "@/actions/recordStoryView";
import { useCallback, useEffect, useState, useRef } from "react";
import Link from "next/link";
import { X, Users } from "lucide-react";
import type { getStories } from "@/actions/getStories";
import { getStoryViewers } from "@/actions/getStoryViewers";
import ImageComp from "./ImageComp";

type StoriesData = Awaited<ReturnType<typeof getStories>>;

type StoryViewerProps = {
  users: StoriesData;
  initialUserIndex: number;
  initialStoryIndex: number;
  onClose: () => void;
  onStoryViewed: (storyId: number) => void;
  singleUserOnly?: boolean;
};

const IMAGE_DURATION = 5000;

function getMediaUrl(path: string, mediaType: string) {
  const endpoint = process.env.NEXT_PUBLIC_URL_ENDPOINT?.replace(/\/$/, "");

  const mediaUrl = path.startsWith("http")
    ? path
    : `${endpoint}/${path.replace(/^\/+/, "")}`;

  if (mediaType === "VIDEO") {
    return `${mediaUrl}?tr=w-720,q-50`;
  }

  return mediaUrl;
}

export default function StoryViewer({
  users,
  initialUserIndex,
  initialStoryIndex,
  onClose,
  onStoryViewed,
  singleUserOnly = false,
}: StoryViewerProps) {
  const [userIndex, setUserIndex] = useState(initialUserIndex);
  const [storyIndex, setStoryIndex] = useState(initialStoryIndex);
  const [progress, setProgress] = useState(0);
  const [viewersOpen, setViewersOpen] = useState(false);

  const [viewers, setViewers] = useState<
    Awaited<ReturnType<typeof getStoryViewers>>["viewers"]
  >([]);

  const [totalViews, setTotalViews] = useState(0);
  const [isStoryOwner, setIsStoryOwner] = useState(false);

  const currentUser = users[userIndex];
  const currentStory = currentUser?.stories[storyIndex];

  const elapsedRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Prevent the background page from scrolling while stories are open.
  useEffect(() => {
    const body = document.body;
    const html = document.documentElement;

    const previousBodyOverflow = body.style.overflow;
    const previousHtmlOverflow = html.style.overflow;

    body.classList.add("story-viewer-open");

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    return () => {
      body.classList.remove("story-viewer-open");

      body.style.overflow = previousBodyOverflow;
      html.style.overflow = previousHtmlOverflow;
    };
  }, []);

  // Record a view whenever a story becomes active.
  useEffect(() => {
    if (!currentStory) return;

    let cancelled = false;

    async function loadStoryViews() {
      try {
        const viewResult = await recordStoryView(currentStory!.id);

        if (cancelled) return;

        if (viewResult.success && viewResult.shouldMarkViewed) {
          onStoryViewed(currentStory!.id);
        }

        const result = await getStoryViewers(currentStory!.id);

        if (cancelled) return;

        setIsStoryOwner(result.success);

        if (result.success) {
          setViewers(result.viewers);
          setTotalViews(result.totalViews);
        } else {
          setViewers([]);
          setTotalViews(0);
        }
      } catch (error) {
        console.error("Failed to load story views:", error);
      }
    }

    setViewersOpen(false);
    setIsStoryOwner(false);
    setViewers([]);
    setTotalViews(0);

    loadStoryViews();

    return () => {
      cancelled = true;
    };
  }, [currentStory?.id, onStoryViewed]);

  const nextStory = useCallback(() => {
    if (!currentUser) return;

    if (storyIndex < currentUser.stories.length - 1) {
      setStoryIndex((index) => index + 1);
      return;
    }

    // Profile viewers must not continue to another user's stories.
    if (singleUserOnly) {
      onClose();
      return;
    }

    if (userIndex < users.length - 1) {
      setUserIndex((index) => index + 1);
      setStoryIndex(0);
      return;
    }

    onClose();
  }, [
    currentUser,
    storyIndex,
    userIndex,
    users.length,
    onClose,
    singleUserOnly,
  ]);

  const previousStory = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((index) => index - 1);
      return;
    }

    if (singleUserOnly) return;

    if (userIndex > 0) {
      const previousUser = users[userIndex - 1];
      setUserIndex((index) => index - 1);
      setStoryIndex(previousUser.stories.length - 1);
    }
  }, [storyIndex, userIndex, users, singleUserOnly]);

  // Automatically advance image stories after five seconds.
  useEffect(() => {
    if (
      !currentStory ||
      currentStory.mediaType !== "IMAGE" ||
      viewersOpen
    ) {
      return;
    }

    const interval = setInterval(() => {
      elapsedRef.current += 50;

      setProgress(
        Math.min((elapsedRef.current / IMAGE_DURATION) * 100, 100)
      );

      if (elapsedRef.current >= IMAGE_DURATION) {
        clearInterval(interval);
        nextStory();
      }
    }, 50);

    return () => clearInterval(interval);
  }, [currentStory?.id, currentStory?.mediaType, viewersOpen, nextStory]);

  // Reset progress when changing stories.
  useEffect(() => {
    elapsedRef.current = 0;
    setProgress(0);
  }, [userIndex, storyIndex]);

  // Pause video while the viewers sheet is open.
  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    if (viewersOpen) {
      video.pause();
    } else {
      video.play().catch((error) => {
        console.error("Video playback failed:", error);
      });
    }
  }, [viewersOpen, currentStory?.id]);

  // Allow Escape and arrow keys to control the viewer.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") nextStory();
      if (event.key === "ArrowLeft") previousStory();
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, nextStory, previousStory]);

  if (!currentUser || !currentStory) return null;

  const mediaUrl = getMediaUrl(
    currentStory.mediaUrl,
    currentStory.mediaType
  );

  return (
    <div className="fixed inset-0 z-50 h-dvh w-full overflow-hidden bg-black text-white flex items-center justify-center">

      {/* STORY MEDIA */}
      {currentStory.mediaType === "VIDEO" ? (
        <video
          ref={videoRef}
          key={currentStory.id}
          src={mediaUrl}
          autoPlay
          muted
          playsInline
          onEnded={nextStory}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;

            if (video.duration && Number.isFinite(video.duration)) {
              setProgress((video.currentTime / video.duration) * 100);
            }
          }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
      ) : (
        <img
          key={currentStory.id}
          src={mediaUrl}
          alt={`Story by ${currentUser.username}`}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
      )}

      {/* PREVIOUS STORY */}
      <button
        type="button"
        aria-label="Previous story"
        onClick={previousStory}
        className="absolute left-0 top-24 bottom-0 w-1/2 z-10 cursor-pointer touch-manipulation"
      />

      {/* NEXT STORY */}
      <button
        type="button"
        aria-label="Next story"
        onClick={nextStory}
        className="absolute right-0 top-24 bottom-0 w-1/2 z-10 cursor-pointer touch-manipulation"
      />

      {/* HEADER AND PROGRESS BARS */}
      <div
        className="
          absolute top-0 left-0 right-0 z-20
          px-3 sm:px-4
          pt-[max(1rem,env(safe-area-inset-top))]
          pb-5
          bg-linear-to-b from-black/70 to-transparent
        "
      >
        {/* PROGRESS BARS */}
        <div className="flex gap-1 mb-3 sm:mb-4">
          {currentUser.stories.map((story, index) => (
            <div
              key={story.id}
              className="h-1 flex-1 rounded-full bg-white/40 overflow-hidden"
            >
              <div
                className="h-full bg-white"
                style={{
                  width:
                    index < storyIndex
                      ? "100%"
                      : index === storyIndex
                        ? `${progress}%`
                        : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* USER DETAILS AND CLOSE BUTTON */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/${currentUser.username}`}
            onClick={onClose}
            className="font-semibold text-sm sm:text-base truncate min-w-0"
          >
            {currentUser.displayName || currentUser.username}
            {currentUser.isOfficial && " ✓"}
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close stories"
            className="shrink-0 p-2 -mr-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <X size={24} className="sm:w-7 sm:h-7" />
          </button>
        </div>
      </div>

      {/* STORY VIEWERS BUTTON */}
      {isStoryOwner && (
        <button
          type="button"
          onClick={() => setViewersOpen(true)}
          className="
            absolute bottom-0 left-3 sm:left-5 z-20
            mb-[max(1.5rem,env(safe-area-inset-bottom))]
            flex items-center gap-2
            rounded-full bg-black/50
            px-3 sm:px-4 py-2
            text-xs sm:text-sm text-white
            backdrop-blur
            hover:bg-black/70 transition-colors
          "
        >
          <Users size={18} />
          <span>{totalViews} views</span>
        </button>
      )}

      {/* VIEWERS BOTTOM SHEET */}
      {viewersOpen && isStoryOwner && (
        <div
          className="
            absolute inset-0 z-30
            flex items-end justify-center
            bg-black/60
          "
          onClick={() => setViewersOpen(false)}
        >
          <div
            className="
              w-full max-w-lg
              rounded-t-2xl
              bg-background text-foreground
              px-4 sm:px-5
              pt-5
              pb-[max(1.25rem,env(safe-area-inset-bottom))]
              max-h-[75dvh]
              overflow-y-auto
            "
            onClick={(event) => event.stopPropagation()}
          >
            {/* SHEET HEADER */}
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-semibold">Story viewers</h2>

                <p className="text-sm text-muted-foreground">
                  {totalViews} {totalViews === 1 ? "view" : "views"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewersOpen(false)}
                aria-label="Close viewers"
                className="p-2 rounded-full hover:bg-muted transition-colors"
              >
                <X size={22} />
              </button>
            </div>

            {/* VIEWERS LIST */}
            {viewers.length === 0 ? (
              <p className="text-center py-8 text-sm text-muted-foreground">
                No viewers yet.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {viewers.map((view) => (
                  <Link
                    key={view.id}
                    href={`/${view.viewer.username}`}
                    onClick={onClose}
                    className="flex items-center gap-3 min-w-0"
                  >
                    <ImageComp
                      src={view.viewer.img || "/no-avatar.png"}
                      alt={`${view.viewer.username}'s profile picture`}
                      w={44}
                      h={44}
                      className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full object-cover"
                    />

                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm sm:text-base truncate">
                        {view.viewer.displayName || view.viewer.username}
                      </p>

                      <p className="text-xs text-muted-foreground truncate">
                        @{view.viewer.username}
                      </p>
                    </div>

                    <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">
                      {new Date(view.viewedAt).toLocaleString()}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
