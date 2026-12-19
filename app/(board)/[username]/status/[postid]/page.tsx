import ImageComp from "@/components/ImageComp"
import { Ellipsis } from "lucide-react"
import Comments from "@/components/Comments"
import Link from "next/link"
import prisma from "@/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import { notFound } from "next/navigation"
import PostInteractions from "@/components/PostInteractions"
import {format} from "timeago.js"


const page = async ({params}:{params: Promise<{ username: string, postid: string }>}) => {
  const { username, postid } = await params;

  const { userId } = await auth();
  if (!userId) return;

  // Get users involved in a block relationship with the current user.
const blocks = await prisma.block.findMany({
  where: {
    OR: [
      { blockerId: userId },
      { blockedId: userId },
    ],
  },
  select: {
    blockerId: true,
    blockedId: true,
  },
});

// Extract the other user's ID from each block relationship.
const blockedUserIds = blocks.map((block) =>
  block.blockerId === userId ? block.blockedId : block.blockerId
);

  const post = await prisma.post.findFirst({
    where: {
      id: Number(postid),
    },
    include: {
      user: {
        select: {
          id: true,
          displayName: true,
          username: true,
          img: true
        }
      },
      _count: {
        select: {
          likes: true,
          rePosts: true,
          comments: {
            where: {
              userId: {
                notIn: blockedUserIds,
              },
            },
          },
        },
      },
      likes: {
        where: {
          userId: userId
        },
        select: {
          id: true
        }
      },
      rePosts: {
        where: {
          userId: userId
        },
        select: {
          id: true
        }
      },
      saves: {
        where: {
          userId: userId
        },
        select: {
          id: true
        }
      },
      comments: {
        where: {
          userId: {
            notIn: blockedUserIds,
          },
        },
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              displayName: true,
              username: true,
              img: true
            }
          },
          _count: {
            select: {
              likes: true,
              rePosts: true,
              comments: {
                where: {
                  userId: {
                    notIn: blockedUserIds,
                  },
                },
              },
            },
          },
          likes: {
            where: {
              userId: userId
            },
            select: {
              id: true
            }
          },
          rePosts: {
            where: {
              userId: userId
            },
            select: {
              id: true
            }
          },
          saves: {
            where: {
              userId: userId
            },
            select: {
              id: true
            }
          },
        }
      }
    }
  });

  if (!post) return notFound();

  // Make sure the URL username matches the post author.
  if (post.user.username !== username) return notFound();

  // Prevent access when either user has blocked the other.
  const blockExists = await prisma.block.findFirst({
    where: {
      OR: [
        {
          blockerId: userId,
          blockedId: post.user.id,
        },
        {
          blockerId: post.user.id,
          blockedId: userId,
        },
      ],
    },
  });

  if (blockExists) return notFound();

  return (
    <div className="w-full min-w-0 p-3 sm:p-4 self-start md:self-center">
      <h1 className="text-2xl font-bold">Post</h1>
      <div className="border-t border-gray-300 mt-4 ">
        <div className="w-full min-w-0 sm:mx-auto max-w-150 border-b last:border-b-0 px-4 sm:px-6 md:px-12 pt-6 md:pt-12 pb-6 md:flex self-center 1xl:self-start">
          <div className="flex items-center md:items-start">
            <ImageComp
              src={post.user.img || "general/noAvatar.png"}
              alt={post.user.displayName || "User Avatar"}
              w={50}
              h={50}
              className={`rounded-full h-fit`}
            />
            <div className="flex min-w-0 flex-1 flex-col justify-center ml-4 md:hidden">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <Link href={`/${post.user.username}`} className="block min-w-0">
                    <p className="font-semibold wrap-break-word">
                      {post.user.displayName || post.user.username}
                    </p>
                  </Link>
                  <p className="text-sm text-foreground/70 truncate">
                    @{post.user.username}
                  </p>
                </div>
                <p className="shrink-0 whitespace-nowrap text-xs text-foreground/70">
                  {format(post.createdAt)}
                </p>
              </div>
            </div>
          </div>
            <div className="">
              {/* FEED HEADER*/}
            <div className="hidden md:flex justify-between  w-full items-center ">
              <div className="flex">
                <Link href={`/${post.user.username}`}>
                  <p className="m-auto ml-8 font-semibold">
                    {post.user.displayName }
                  </p>
                </Link>
                <p className="m-auto ml-4 text-sm text-foreground/70">
                  @{post.user.username}
                </p>
                <p className="ml-4 shrink-0 whitespace-nowrap text-sm text-foreground/70">
                  {format(post.createdAt)}
                </p>
              </div>
            </div>
            {/* FEED BODY*/}
            <div className="md:ml-8 min-w-0 pt-6 flex flex-col gap-4 w-full">
              <p className="min-w-0 wrap-break-word whitespace-pre-wrap">
                {post.desc}
              </p>
              {(post.img && post.img !== null) && <ImageComp
                src={post.img}
                alt={post.user.displayName || "User Avatar"}
                w={600}
                h={post.imgHeight || 600}
                className="block w-full max-w-full h-auto max-h-125 rounded-2xl object-contain"
                tr={true}
              />}
            </div>
            {/* FEED FOOTER*/}
            <div className="">
              <PostInteractions 
                isLiked={!!post.likes.length} 
                isReposted={!!post.rePosts.length} 
                isSaved={!!post.saves.length} 
                count={post._count}
                postId={post.id}
                username={post.user.username}
                userId={post.user.id}
              />
            </div>
          </div>
        </div>
      </div>
      <Comments comments={post.comments} postId={post.id} username={post.user.username} />
    </div>
  )
}

export default page
