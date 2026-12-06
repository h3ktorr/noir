
"use client";

import { useCallback, useEffect, useState } from "react";
import { Quote, RefreshCw, Sparkles } from "lucide-react";

type InspirationResponse = {
  quote: string;
  author: string;
  date: string | null;
  updatedAt: string;
};

export default function TodaysInspiration() {
  const [inspiration, setInspiration] =
    useState<InspirationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInspiration = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      const response = await fetch("/api/inspiration", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load today's inspiration.");
      }

      const data: InspirationResponse = await response.json();

      setInspiration(data);
    } catch (err) {
      console.error("Today's Inspiration error:", err);
      setError("Unable to load today's inspiration right now.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchInspiration();

    // Check for a new daily quote every hour.
    const interval = setInterval(() => {
      fetchInspiration(true);
    }, 60 * 60 * 1000);

    return () => clearInterval(interval);
  }, [fetchInspiration]);

  const formattedDate = inspiration?.date
    ? new Date(`${inspiration.date}T00:00:00`).toLocaleDateString(
        "en-US",
        {
          weekday: "long",
          month: "long",
          day: "numeric",
        }
      )
    : null;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-violet-200/60 bg-gradient-to-br from-violet-100 via-white to-purple-50 p-5 shadow-sm dark:border-violet-400/10 dark:from-violet-950/40 dark:via-[#171717] dark:to-purple-950/30">
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-violet-300/20 blur-3xl dark:bg-violet-500/10" />

      <div className="relative">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-violet-200/70 p-2 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300">
              <Sparkles size={16} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                Today's Inspiration
              </h2>

              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {formattedDate || "A thought for the day"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchInspiration(true)}
            disabled={loading || refreshing}
            aria-label="Refresh today's inspiration"
            className="rounded-full p-2 text-neutral-500 transition hover:bg-violet-200/60 hover:text-violet-800 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
        </div>

        {loading ? (
          <div className="animate-pulse space-y-3 py-3">
            <div className="h-4 w-4/5 rounded bg-violet-200/70 dark:bg-white/10" />
            <div className="h-4 w-full rounded bg-violet-200/70 dark:bg-white/10" />
            <div className="h-4 w-2/3 rounded bg-violet-200/70 dark:bg-white/10" />
            <div className="ml-auto h-3 w-1/3 rounded bg-violet-200/70 dark:bg-white/10" />
          </div>
        ) : error ? (
          <div className="py-5 text-center">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {error}
            </p>

            <button
              type="button"
              onClick={() => fetchInspiration(true)}
              className="mt-2 text-xs font-semibold text-violet-700 hover:underline dark:text-violet-300"
            >
              Try again
            </button>
          </div>
        ) : inspiration ? (
          <>
            <Quote
              size={25}
              className="mb-3 text-violet-400/70 dark:text-violet-300/50"
            />

            <blockquote className="text-base font-semibold leading-relaxed tracking-tight text-neutral-800 dark:text-neutral-100">
              "{inspiration.quote}"
            </blockquote>

            <div className="mt-4 flex items-center justify-end gap-2">
              <div className="h-px w-5 bg-violet-400/50" />

              <p className="text-xs font-semibold text-violet-800 dark:text-violet-300">
                {inspiration.author}
              </p>
            </div>
          </>
        ) : null}

        <div className="mt-5 border-t border-violet-200/60 pt-3 dark:border-white/10">
          <a
            href="https://zenquotes.io/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-neutral-500 transition hover:text-violet-700 dark:text-neutral-400 dark:hover:text-violet-300"
          >
            Quotes provided by ZenQuotes
          </a>
        </div>
      </div>
    </section>
  );
}
