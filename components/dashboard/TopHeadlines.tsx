
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Newspaper,
  RefreshCw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

type NewsArticle = {
  id: string;
  title: string;
  description: string;
  url: string;
  imageUrl: string | null;
  source: string;
  publishedAt: string | null;
};

type NewsResponse = {
  articles: NewsArticle[];
};

export default function TopHeadlines() {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchHeadlines = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);

      const response = await fetch("/api/news", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load headlines.");
      }

      const data = (await response.json()) as NewsResponse;

      setArticles(data.articles || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Headlines fetch error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load headlines."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchHeadlines();

    const interval = window.setInterval(() => {
      void fetchHeadlines();
    }, 15 * 60 * 1000);

    return () => window.clearInterval(interval);
  }, [fetchHeadlines]);

  const getPublishedTime = (date: string | null) => {
    if (!date) return "Recently";

    const timestamp = new Date(date);

    if (Number.isNaN(timestamp.getTime())) {
      return "Recently";
    }

    return formatDistanceToNow(timestamp, {
      addSuffix: true,
    });
  };

  return (
    <section className="rounded-2xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#151515] p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Newspaper size={18} className="text-gray-500" />

            <h2 className="text-lg font-bold">
              Top Headlines
            </h2>
          </div>

          <p className="text-xs text-gray-500 mt-1">
            Around the world
          </p>
        </div>

        <button
          onClick={() => void fetchHeadlines()}
          disabled={refreshing}
          className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition disabled:opacity-50"
          aria-label="Refresh headlines"
          title="Refresh headlines"
        >
          <RefreshCw
            size={16}
            className={`text-gray-500 ${
              refreshing ? "animate-spin" : ""
            }`}
          />
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="mt-5 space-y-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="animate-pulse space-y-2">
              <div className="h-3 w-1/3 rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-4 w-full rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-4 w-4/5 rounded bg-gray-200 dark:bg-white/10" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && articles.length === 0 && (
        <div className="mt-5 text-center py-5">
          <p className="text-sm text-gray-500">{error}</p>

          <button
            onClick={() => void fetchHeadlines()}
            disabled={refreshing}
            className="mt-3 text-sm font-semibold text-purple-600 hover:text-purple-700"
          >
            Try again
          </button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && articles.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-6">
          No headlines available right now.
        </p>
      )}

      {/* Articles */}
      {!loading && articles.length > 0 && (
        <div className="mt-4 divide-y divide-black/5 dark:divide-white/10">
          {articles.map((article, index) => (
            <a
              key={article.id}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block py-4 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">
                  {article.source}
                </span>

                <span className="text-gray-300 dark:text-gray-600">
                  ·
                </span>

                <span className="text-[10px] text-gray-500">
                  {getPublishedTime(article.publishedAt)}
                </span>
              </div>

              <div className="flex items-start gap-2">
                <h3 className="text-sm font-semibold leading-relaxed text-gray-800 dark:text-gray-200 group-hover:text-purple-600 transition-colors">
                  {article.title}
                </h3>

                <ExternalLink
                  size={13}
                  className="mt-1 shrink-0 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity"
                />
              </div>

              {article.description && (
                <p className="mt-1.5 text-xs leading-relaxed text-gray-500 line-clamp-2">
                  {article.description}
                </p>
              )}
            </a>
          ))}
        </div>
      )}

      {/* Footer */}
      {!loading && articles.length > 0 && (
        <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/10 flex items-center justify-between">
          <span className="text-[10px] text-gray-400">
            {lastUpdated
              ? `Updated ${formatDistanceToNow(lastUpdated, {
                  addSuffix: true,
                })}`
              : "Latest headlines"}
          </span>

          <span className="text-[10px] font-medium text-gray-400">
            Powered by NewsData.io
          </span>
        </div>
      )}

      {!loading && error && articles.length > 0 && (
        <p className="mt-3 text-[11px] text-amber-600">
          Couldn't refresh headlines. Showing previously loaded news.
        </p>
      )}
    </section>
  );
}
