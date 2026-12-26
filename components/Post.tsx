
import { Repeat, MapPin } from "lucide-react";
import ImageComp from "./ImageComp";
import Link from "next/link";
import { Post as PostType } from "@prisma/client";
import { format } from "timeago.js";
import PostInteractions from "./PostInteractions";

type PostWithDetails = PostType & {
  user: {
    displayName: string | null;
    username: string;
    img: string | null;
  };
  rePost?: (PostType & {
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
  }) | null;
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
};

const Post = ({
  comment,
  post,
  fullWidth = false,
}: {
  comment?: boolean;
  post: PostWithDetails;
  fullWidth?: boolean;
}) => {
  const originalPost = post.rePost || post;

  const hasLocation =
    originalPost.locationName &&
    originalPost.locationAddress;

  const mapUrl =
    originalPost.locationLatitude !== null &&
    originalPost.locationLongitude !== null
      ? `https://www.google.com/maps?q=${originalPost.locationLatitude},${originalPost.locationLongitude}`
      : null;

  return (
    <div
      className={`
        w-full min-w-0
        ${fullWidth ? "max-w-none" : "max-w-150"}
        self-center 1xl:self-start
        border-b last:border-b-0
        pb-6
        ${
          comment
            ? "pt-6 h-fit"
            : "px-4 sm:px-6 md:px-12 pt-6 md:pt-12"
        }
      `}
    >
      {/* REPOST HEADER */}
      {post.rePostId && (
        <div className="flex items-center gap-3 sm:gap-4 mb-6 min-w-0">
          <Repeat
            size={20}
            className="text-foreground shrink-0"
          />
          <p className="text-sm sm:text-base min-w-0 wrap-break-word">
            {post.user.displayName} Reposted
          </p>
        </div>
      )}

      <div className="md:flex min-w-0">
        {/* AVATAR AND MOBILE USER DETAILS */}
        <div className="flex shrink-0">
          <ImageComp
            src={originalPost.user.img || "general/noAvatar.png"}
            alt={originalPost.user.displayName || "User Avatar"}
            w={50}
            h={50}
            className={`rounded-full h-fit shrink-0 ${
              comment ? "w-9 h-9" : ""
            }`}
          />

          <div className="flex flex-col justify-center min-w-0 flex-1 ml-3 md:hidden">
            <div className="flex items-center justify-between gap-2 min-w-0 mr-3">
              <Link
                href={`/${originalPost.user.username}`}
                className="min-w-0"
              >
                <p className="font-semibold truncate">
                  {originalPost.user.displayName ||
                    originalPost.user.username}
                </p>
              </Link>

              <p className="text-xs text-foreground/70 whitespace-nowrap shrink-0">
                {format(originalPost.createdAt)}
              </p>
            </div>

            <p className="text-xs text-foreground/70 truncate">
              @{originalPost.user.username}
            </p>
          </div>
        </div>

        <div className="w-full min-w-0">
          {/* DESKTOP FEED HEADER */}
          <div className="hidden md:flex w-full min-w-0 items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Link
                href={`/${originalPost.user.username}`}
                className="min-w-0"
              >
                <p className="ml-8 truncate font-semibold">
                  {originalPost.user.displayName ||
                    originalPost.user.username}
                </p>
              </Link>

              <p className="shrink-0 text-sm text-foreground/70">
                @{originalPost.user.username}
              </p>

              <p className="shrink-0 whitespace-nowrap text-sm text-foreground/70">
                {format(originalPost.createdAt)}
              </p>
            </div>
          </div>

          {/* FEED BODY */}
          <Link
            href={`/${originalPost.user.username}/status/${originalPost.id}`}
            className="block min-w-0"
          >
            <div
              className={`
                md:ml-8
                flex flex-col gap-4
                w-full min-w-0
                justify-start
                ${comment ? "pt-2" : "pt-4"}
              `}
            >
              <p className="w-full min-w-0 wrap-anywhere whitespace-pre-wrap ml-2 md:ml-0 text-sm sm:text-base">
                {originalPost.desc}
              </p>

              {originalPost.img && (
                <ImageComp
                  src={originalPost.img}
                  alt={originalPost.user.displayName || "Post image"}
                  w={600}
                  h={originalPost.imgHeight || 600}
                  className="
                    block
                    w-full max-w-full
                    mx-auto
                    h-auto max-h-125
                    rounded-2xl
                    object-contain
                  "
                  tr={true}
                />
              )}
            </div>
          </Link>

          {/* POST LOCATION */}
          {hasLocation && (
            <div className="md:ml-8 mt-3 ml-2">
              {mapUrl ? (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-w-0 text-sm text-foreground/70 hover:text-primary transition-colors"
                >
                  <MapPin
                    size={16}
                    className="shrink-0 text-primary"
                  />

                  <span className="min-w-0">
                    <span className="font-medium text-foreground">
                      {originalPost.locationName}
                    </span>

                    <span className="ml-1">
                      · {originalPost.locationAddress}
                    </span>
                  </span>
                </a>
              ) : (
                <div className="inline-flex items-center gap-2 text-sm text-foreground/70">
                  <MapPin
                    size={16}
                    className="shrink-0 text-primary"
                  />
                  <span>
                    {originalPost.locationName} · {originalPost.locationAddress}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* FEED FOOTER */}
          <PostInteractions
            postId={originalPost.id}
            count={originalPost._count}
            isLiked={!!originalPost.likes.length}
            isReposted={!!originalPost.rePosts.length}
            isSaved={!!originalPost.saves.length}
            comment={comment}
            username={originalPost.user.username}
            userId={originalPost.userId}
          />
        </div>
      </div>
    </div>
  );
};

export default Post;
