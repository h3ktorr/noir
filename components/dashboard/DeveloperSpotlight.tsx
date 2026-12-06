
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Github,
  MapPin,
  RefreshCw,
  Users,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

type Developer = {
  username: string;
  name: string | null;
  avatar: string;
  profileUrl: string;
  bio: string | null;
  followers: number;
  following: number;
  publicRepos: number;
  location: string | null;
};

type DeveloperResponse = {
  developers: Developer[];
  updatedAt: string;
};

export default function DeveloperSpotlight() {
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const fetchDevelopers = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      const response = await fetch("/api/developer-spotlight", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load developer profiles.");
      }

      const data: DeveloperResponse = await response.json();

      setDevelopers(data.developers);
      setUpdatedAt(data.updatedAt);
    } catch (err) {
      console.error("Developer Spotlight error:", err);
      setError("Unable to load developers right now.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDevelopers();

    const interval = setInterval(() => {
      fetchDevelopers(true);
    }, 6 * 60 * 60 * 1000);

    return () => clearInterval(interval);
  }, [fetchDevelopers]);

  const formatNumber = (value: number) =>
    new Intl.NumberFormat("en", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);

  const getUpdatedText = () => {
    if (!updatedAt) return null;

    return formatDistanceToNow(new Date(updatedAt), {
      addSuffix: true,
    });
  };

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#171717]">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-neutral-900 dark:text-white">
            Developer Spotlight
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Discover developers on GitHub
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchDevelopers(true)}
          disabled={loading || refreshing}
          aria-label="Refresh developer spotlight"
          className="rounded-full p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex animate-pulse gap-3">
              <div className="h-11 w-11 shrink-0 rounded-full bg-neutral-200 dark:bg-neutral-700" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-3 w-2/5 rounded bg-neutral-200 dark:bg-neutral-700" />
                <div className="h-3 w-4/5 rounded bg-neutral-200 dark:bg-neutral-700" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="py-6 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {error}
          </p>
          <button
            type="button"
            onClick={() => fetchDevelopers(true)}
            className="mt-2 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-400"
          >
            Try again
          </button>
        </div>
      ) : developers.length === 0 ? (
        <p className="py-6 text-center text-sm text-neutral-500">
          No developers available right now.
        </p>
      ) : (
        <div className="space-y-4">
          {developers.map((developer) => (
            <div
              key={developer.username}
              className="flex gap-3"
            >
              <a
                href={developer.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800"
              >
                <img
                  src={developer.avatar}
                  alt={`${developer.username}'s avatar`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </a>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <a
                      href={developer.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate text-sm font-semibold text-neutral-900 hover:text-violet-600 dark:text-white dark:hover:text-violet-400"
                    >
                      {developer.name || developer.username}
                    </a>

                    <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      @{developer.username}
                    </p>
                  </div>

                  <a
                    href={developer.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${developer.username}'s GitHub profile`}
                    className="shrink-0 rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <ArrowUpRight size={15} />
                  </a>
                </div>

                {developer.bio && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {developer.bio}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="flex items-center gap-1">
                    <Users size={12} />
                    {formatNumber(developer.followers)} followers
                  </span>

                  <span className="flex items-center gap-1">
                    <BookOpen size={12} />
                    {formatNumber(developer.publicRepos)} repos
                  </span>

                  {developer.location && (
                    <span className="flex min-w-0 items-center gap-1">
                      <MapPin size={12} />
                      <span className="truncate">
                        {developer.location}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 dark:border-white/10">
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs font-semibold text-neutral-600 transition hover:text-violet-600 dark:text-neutral-300 dark:hover:text-violet-400"
        >
          <Github size={14} />
          Explore GitHub
          <ArrowUpRight size={12} />
        </a>

        <span className="text-[10px] text-neutral-400">
          {getUpdatedText() || "GitHub"}
        </span>
      </div>
    </section>
  );
}
