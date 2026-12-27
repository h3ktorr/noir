
import Feed from "@/components/Feed";
import { MapPin, CalendarDays } from "lucide-react";
import ImageComp from "@/components/ImageComp";
import LogoutButton from "@/components/LogoutButton";
import ProfileAvatar from "@/components/ProfileAvatar";
import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import FollowButton from "@/components/FollowButton";
import EditProfile from "@/components/EditProfile";
import ProfileActions from "@/components/ProfileActions";
import { getBlockStatus } from "@/actions/getBlockStatus";
import ProfileFollowStats from "@/components/ProfileFollowStats";
import MessageButton from "@/components/MessageButton";
import { getStories } from "@/actions/getStories";

const page = async ({ params }: { params: Promise<{ username: string }> }) => {
  const { username } = await params;

  const { userId } = await auth();

  const user = await prisma.user.findUnique({
    where: { username },
    include: {
      _count: {
        select: {
          followers: true,
          following: true,
        },
      },
      following: userId
        ? {
            where: {
              followerId: userId,
            },
          }
        : undefined,
    },
  });

  if (!user) return notFound();

  const isOwnProfile = userId === user.id;

  const blockStatus =
    userId && !isOwnProfile
      ? await getBlockStatus(user.id)
      : { isBlockedByMe: false, hasBlockedMe: false };

  // Check whether the profile owner also follows the current user.
  const isFollowedByUser =
    userId && !isOwnProfile
      ? !!(await prisma.follow.findFirst({
          where: {
            followerId: user.id,
            followingId: userId,
          },
          select: { id: true },
        }))
      : false;

  const isMutualFollow =
    !!userId && !!user.following?.length && isFollowedByUser;

  // Fetch stories only when the profile is accessible.
  const stories =
    userId &&
    !blockStatus.isBlockedByMe &&
    !blockStatus.hasBlockedMe
      ? await getStories()
      : [];

  return (
    <div className="w-full min-w-0">
      <div className="w-full border-b border-gray-300 mb-6">
        {/* COVER + AVATAR */}
        <div className="relative w-full">
          {/* COVER */}
          <div className="relative h-40 w-full overflow-hidden bg-gray-300 sm:h-56 md:h-72">
            {user.cover && (
              <div className="absolute inset-0 w-full h-full">
                <ImageComp
                  src={user.cover}
                  alt="Cover"
                  tr={true}
                  w={1200}
                  h={288}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* AVATAR */}
          <ProfileAvatar
            users={stories}
            profileUserId={user.id}
            image={user.img || "general/noAvatar.png"}
            displayName={user.displayName}
          />
        </div>

        {/* PROFILE CONTENT */}
        <div className="flex max-w-4xl flex-col gap-4 px-4 pb-6 pt-16 sm:gap-5 sm:px-6 sm:pt-20">
          {/* NAME + USERNAME + ACTIONS */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="wrap-break-word text-xl font-bold leading-tight sm:text-2xl">
                {user.displayName}
              </h1>

              <p className="mt-1 break-all text-sm text-foreground/60">
                @{user.username}
              </p>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 sm:gap-3">
              {userId === user.id ? (
                <>
                  <EditProfile user={user} />
                  <LogoutButton />
                </>
              ) : (
                <>
                  <ProfileActions
                    userId={user.id}
                    username={user.username}
                    isBlocked={blockStatus.isBlockedByMe}
                  />

                  {!blockStatus.isBlockedByMe &&
                    !blockStatus.hasBlockedMe && (
                      <>
                        {isMutualFollow && (
                          <MessageButton userId={user.id} />
                        )}

                        <FollowButton
                          userId={user.id}
                          isFollowed={!!user.following?.length}
                        />
                      </>
                    )}
                </>
              )}
            </div>
          </div>

          {/* BIO */}
          {user.bio && (
            <p className="max-w-xl wrap-break-word text-sm leading-relaxed text-foreground sm:text-base">
              {user.bio}
            </p>
          )}

          {/* JOB & LOCATION & DATE */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-textGray sm:text-[15px]">
            {user.location && (
              <div className="flex min-w-0 items-center gap-2">
                <MapPin size={18} className="shrink-0 sm:h-5 sm:w-5" />
                <span>{user.location}</span>
              </div>
            )}

            <div className="flex min-w-0 items-center gap-2">
              <CalendarDays size={18} className="shrink-0 sm:h-5 sm:w-5" />
              <span>
                Joined{" "}
                {new Date(user.createdAt.toString()).toLocaleDateString(
                  "en-Us",
                  { month: "long", year: "numeric" }
                )}
              </span>
            </div>
          </div>

          {/* FOLLOW STATS */}
          <ProfileFollowStats
            username={user.username}
            followersCount={user._count.following}
            followingCount={user._count.followers}
          />
        </div>
      </div>

      {blockStatus.hasBlockedMe && (
        <div className="mx-auto max-w-xl px-6 py-12 text-center">
          <h2 className="text-xl font-semibold">Profile unavailable</h2>
          <p className="mt-2 text-sm text-foreground/60">
            This profile isn't available to you.
          </p>
        </div>
      )}

      {!blockStatus.hasBlockedMe && <Feed userProfileId={user.id} />}
    </div>
  );
};

export default page;
