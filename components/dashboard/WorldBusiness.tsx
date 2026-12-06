
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  ExternalLink,
  Globe2,
  RefreshCw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

type WorldBusinessArticle = {
  id: string;
  title: string;
  description: string;
  url: string;
  imageUrl: string | null;
  source: string;
  publishedAt: string | null;
  categories: string[];
};

type WorldBusinessResponse = {
  articles: WorldBusinessArticle[];
};

export default function WorldBusiness() {
  const [articles, setArticles] = useState<WorldBusinessArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchNews = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);

      const response = await fetch("/api/news/world-business", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load world and business news.");
      }

      const data = (await response.json()) as WorldBusinessResponse;

      setArticles(data.articles || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("World and business news fetch error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load world and business news."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchNews();

    const interval = window.setInterval(() => {
      void fetchNews();
    }, 60 * 60 * 1000);

    return () => window.clearInterval(interval);
  }, [fetchNews]);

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

  const getCategoryLabel = (categories: string[]) => {
    const normalized = categories.map((category) =>
      category.toLowerCase()
    );

    if (normalized.includes("business")) return "Business";
    if (normalized.includes("world")) return "World";

    return "International";
  };

  const getCategoryStyle = (categories: string[]) => {
    const category = getCategoryLabel(categories);

    return category === "Business"
      ? "bg-blue-500/10 text-blue-600"
      : "bg-emerald-500/10 text-emerald-600";
  };

  return (
    <section className="rounded-2xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#151515] p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Globe2 size={18} className="text-gray-500" />

            <h2 className="text-lg font-bold">
              World & Business
            </h2>
          </div>

          <p className="text-xs text-gray-500 mt-1">
            Global affairs and the economy
          </p>
        </div>

        <button
          onClick={() => void fetchNews()}
          disabled={refreshing}
          className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition disabled:opacity-50"
          aria-label="Refresh world and business news"
          title="Refresh news"
        >
          <RefreshCw
            size={16}
            className={`text-gray-500 ${
              refreshing ? "animate-spin" : ""
            }`}
          />
        </button>
      </div>

      {/* Topic labels */}
      <div className="flex items-center gap-2 mt-4">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-600 px-2.5 py-1 text-[10px] font-semibold">
          <Globe2 size={11} />
          World
        </span>

        <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 text-blue-600 px-2.5 py-1 text-[10px] font-semibold">
          <Building2 size={11} />
          Business
        </span>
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
            onClick={() => void fetchNews()}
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
          No world or business stories available right now.
        </p>
      )}

      {/* Articles */}
      {!loading && articles.length > 0 && (
        <div className="mt-4 divide-y divide-black/5 dark:divide-white/10">
          {articles.map((article) => (
            <a
              key={article.id}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block py-4 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${getCategoryStyle(
                    article.categories
                  )}`}
                >
                  {getCategoryLabel(article.categories)}
                </span>

                <span className="text-[10px] text-gray-500">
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
              : "Latest global news"}
          </span>

          <span className="text-[10px] font-medium text-gray-400">
            Powered by NewsData.io
          </span>
        </div>
      )}

      {!loading && error && articles.length > 0 && (
        <p className="mt-3 text-[11px] text-amber-600">
          Couldn't refresh news. Showing previously loaded stories.
        </p>
      )}
    </section>
  );
}
