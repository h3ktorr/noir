
"use client";

import { AppContext } from "@/context/AppContext";
import { useContext, useEffect, useState } from "react";
import {
  House,
  Mail,
  Bell,
  User,
  SquarePen,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { socket } from "@/socket";
import { getUnreadMessageCount } from "@/actions/getUnreadMessageCount";

const Sidebar = () => {
  const { openCreatePost } = useContext(AppContext)!;
  const pathname = usePathname();

  const { user, isLoaded } = useUser();
  const username = user?.username;

  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);

  useEffect(() => {
    if (!isLoaded || !user) return;

    let cancelled = false;

    const fetchUnreadCount = async () => {
      try {
        const response = await fetch("/api/notifications/unread");

        if (!response.ok) return;

        const data = await response.json();

        if (!cancelled) {
          setUnreadCount(data.count);
        }
      } catch (error) {
        console.error("Failed to fetch unread notifications:", error);
      }
    };

    fetchUnreadCount();

    const handleNotification = (notification: {
      id: string;
      read: boolean;
    }) => {
      if (!notification.read) {
        setUnreadCount((prev) => prev + 1);
      }
    };

    const handleNotificationRead = () => {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    };

    const handleAllNotificationsRead = () => {
      setUnreadCount(0);
    };

    socket.on("getNotification", handleNotification);

    window.addEventListener("notificationRead", handleNotificationRead);
    window.addEventListener("notificationsRead", handleAllNotificationsRead);

    return () => {
      cancelled = true;

      socket.off("getNotification", handleNotification);

      window.removeEventListener("notificationRead", handleNotificationRead);
      window.removeEventListener(
        "notificationsRead",
        handleAllNotificationsRead
      );
    };
  }, [user, isLoaded]);

  useEffect(() => {
    if (!isLoaded || !user) return;

    let cancelled = false;

    const fetchUnreadMessages = async () => {
      try {
        const count = await getUnreadMessageCount();

        if (!cancelled) {
          setUnreadMessageCount(count);
        }
      } catch (error) {
        console.error("Failed to fetch unread messages:", error);
      }
    };

    fetchUnreadMessages();

    const handleInboxUpdate = () => {
      fetchUnreadMessages();
    };

    socket.on("inbox:update", handleInboxUpdate);

    return () => {
      cancelled = true;
      socket.off("inbox:update", handleInboxUpdate);
    };
  }, [user, isLoaded]);

  const isHomeActive = pathname === "/";
  const isMessagesActive = pathname.startsWith("/messages");
  const isNotificationsActive = pathname.startsWith("/notifications");
  const isProfileActive =
    !!username &&
    (pathname === `/${username}` || pathname.startsWith(`/${username}/`));

  const iconClass = "w-7 h-7 md:w-11.25 md:h-11.25";

  const linkClass = `
    relative flex items-center justify-center
    w-12 h-12 md:w-14 md:h-14
    rounded-xl
    transition-colors
    hover:bg-foreground/5
    focus-visible:outline-none
    focus-visible:ring-2 focus-visible:ring-primary
  `;

  return (
    <aside
      className="
        fixed z-50
        left-0 bottom-0
        w-full h-16
        flex flex-row items-center justify-around
        px-2
        border-t border-foreground
        bg-background text-foreground

        pb-[env(safe-area-inset-bottom)]

        md:top-0 md:bottom-auto
        md:left-0
        md:w-24 md:h-screen
        md:flex-col md:justify-center
        md:gap-10
        md:px-0 md:pb-0
        md:border-t-0 md:border-r
      "
    >
      {/* HOME */}
      <Link
        href="/"
        aria-label="Home"
        aria-current={isHomeActive ? "page" : undefined}
        className={linkClass}
      >
        <House
          className={iconClass}
          fill={isHomeActive ? "currentColor" : "none"}
        />
      </Link>

      {/* MESSAGES */}
      <Link
        href="/messages"
        aria-label="Messages"
        aria-current={isMessagesActive ? "page" : undefined}
        className={linkClass}
      >
        <Mail
          className={iconClass}
          fill={isMessagesActive ? "currentColor" : "none"}
        />

        {unreadMessageCount > 0 && (
          <span
            className="
              absolute top-0 right-0
              flex h-5 min-w-5 items-center justify-center
              rounded-full bg-red-500 px-1
              text-[10px] font-bold text-white
              translate-x-1/4 -translate-y-1/4
            "
          >
            {unreadMessageCount > 99 ? "99+" : unreadMessageCount}
          </span>
        )}
      </Link>

      {/* NOTIFICATIONS */}
      <Link
        href="/notifications"
        aria-label="Notifications"
        aria-current={isNotificationsActive ? "page" : undefined}
        className={linkClass}
      >
        <Bell
          className={iconClass}
          fill={isNotificationsActive ? "currentColor" : "none"}
        />

        {unreadCount > 0 && (
          <span
            className="
              absolute top-0 right-0
              flex h-5 min-w-5 items-center justify-center
              rounded-full bg-red-500 px-1
              text-[10px] font-bold text-white
              translate-x-1/4 -translate-y-1/4
            "
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Link>

      {/* PROFILE */}
      {isLoaded && username && (
        <Link
          href={`/${username}`}
          aria-label="Profile"
          aria-current={isProfileActive ? "page" : undefined}
          className={linkClass}
        >
          <User
            className={iconClass}
            fill={isProfileActive ? "currentColor" : "none"}
          />
        </Link>
      )}

      {/* CREATE POST */}
      <button
        type="button"
        onClick={openCreatePost}
        aria-label="Create post"
        className={`
          ${linkClass}
          text-foreground
          cursor-pointer
        `}
      >
        <SquarePen className={iconClass} />
      </button>
    </aside>
  );
};

export default Sidebar;
