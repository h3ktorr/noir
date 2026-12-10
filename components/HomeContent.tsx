
"use client";

import { useState, type ReactNode } from "react";
import { House, Newspaper } from "lucide-react";

type HomeContentProps = {
  stories: ReactNode;
  feed: ReactNode;
  dashboard: ReactNode;
};

type HomeTab = "feed" | "daily";

export default function HomeContent({
  stories,
  feed,
  dashboard,
}: HomeContentProps) {
  const [activeTab, setActiveTab] = useState<HomeTab>("feed");

  return (
    <div className="md:w-[calc(100vw-180px)] w-full min-w-0">
      {/* MOBILE TAB SWITCHER */}
      <div className="lg:hidden px-4 pt-3 pb-3">
        <div
          role="tablist"
          aria-label="Homepage sections"
          className="grid grid-cols-2 gap-1 rounded-xl bg-foreground/5 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "feed"}
            onClick={() => setActiveTab("feed")}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              activeTab === "feed"
                ? "bg-background text-foreground shadow-sm"
                : "text-foreground/55 hover:text-foreground"
            }`}
          >
            <House size={17} />
            Feed
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "daily"}
            onClick={() => setActiveTab("daily")}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              activeTab === "daily"
                ? "bg-background text-foreground shadow-sm"
                : "text-foreground/55 hover:text-foreground"
            }`}
          >
            <Newspaper size={17} />
            NOIR Daily
          </button>
        </div>
      </div>

      {/* STORIES */}
      <div
        className={`${activeTab === "feed" ? "block" : "hidden"} lg:block`}
      >
        {stories}
      </div>

      
      {/* FEED AND DASHBOARD */}
      <div className="flex w-full min-w-0 grow min-h-0">
        {/* SOCIAL FEED */}
        <div
          className={`
            min-w-0
            w-full
            lg:w-auto
            lg:flex-1
            lg:max-w-[600px]
            ${
              activeTab === "feed" ? "block" : "hidden"
            }
            lg:block
          `}
        >
          {feed}
        </div>

        {/* NOIR DAILY DASHBOARD */}
        <div
          className={`
            min-w-0
            w-full
            flex-1
            overflow-y-auto
            ${
              activeTab === "daily" ? "block" : "hidden"
            }
            lg:block
            lg:max-h-screen
          `}
        >
          <div className="w-full lg:w-11/12 mx-auto px-4 lg:px-0 py-4 space-y-4">
            {dashboard}
          </div>
        </div>
      </div>

    </div>
  );
}
