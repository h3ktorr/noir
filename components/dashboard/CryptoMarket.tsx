
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Coins,
  RefreshCw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

type CryptoCoin = {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number | null;
  lastUpdatedAt: number | null;
};

type CryptoResponse = {
  coins: CryptoCoin[];
  updatedAt: string;
};

const coinDetails = {
  bitcoin: {
    symbol: "BTC",
    name: "Bitcoin",
    icon: "₿",
    color: "bg-orange-500/10 text-orange-500",
  },
  ethereum: {
    symbol: "ETH",
    name: "Ethereum",
    icon: "Ξ",
    color: "bg-indigo-500/10 text-indigo-500",
  },
  solana: {
    symbol: "SOL",
    name: "Solana",
    icon: "◎",
    color: "bg-purple-500/10 text-purple-500",
  },
};

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: price < 1 ? 4 : 2,
    maximumFractionDigits: price < 1 ? 6 : 2,
  }).format(price);
}

function formatChange(change: number | null) {
  if (change === null || !Number.isFinite(change)) {
    return "—";
  }

  return `${change > 0 ? "+" : ""}${change.toFixed(2)}%`;
}

export default function CryptoMarket() {
  const [coins, setCoins] = useState<CryptoCoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchPrices = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);

      const response = await fetch("/api/crypto", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load cryptocurrency prices.");
      }

      const data = (await response.json()) as CryptoResponse;

      setCoins(data.coins || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Crypto market fetch error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load cryptocurrency prices."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchPrices();

    const interval = window.setInterval(() => {
      void fetchPrices();
    }, 5 * 60 * 1000);

    return () => window.clearInterval(interval);
  }, [fetchPrices]);

  return (
    <section className="rounded-2xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#151515] p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Coins size={18} className="text-gray-500" />

            <h2 className="text-lg font-bold">
              Crypto Market
            </h2>
          </div>

          <p className="text-xs text-gray-500 mt-1">
            Cryptocurrency prices
          </p>
        </div>

        <button
          onClick={() => void fetchPrices()}
          disabled={refreshing}
          className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition disabled:opacity-50"
          aria-label="Refresh cryptocurrency prices"
          title="Refresh prices"
        >
          <RefreshCw
            size={16}
            className={`text-gray-500 ${
              refreshing ? "animate-spin" : ""
            }`}
          />
        </button>
      </div>

      {/* Market label */}
      <div className="flex items-center justify-between mt-4 mb-3">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
          Top cryptocurrencies
        </span>

        <span className="text-[10px] text-gray-400">
          USD · 24h
        </span>
      </div>

      {/* Loading */}
      {loading && (
        <div className="space-y-5 py-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-white/10" />

                <div className="space-y-2">
                  <div className="h-3 w-20 rounded bg-gray-200 dark:bg-white/10" />
                  <div className="h-2 w-10 rounded bg-gray-200 dark:bg-white/10" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="h-3 w-20 rounded bg-gray-200 dark:bg-white/10" />
                <div className="h-2 w-12 ml-auto rounded bg-gray-200 dark:bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && coins.length === 0 && (
        <div className="text-center py-6">
          <p className="text-sm text-gray-500">{error}</p>

          <button
            onClick={() => void fetchPrices()}
            disabled={refreshing}
            className="mt-3 text-sm font-semibold text-purple-600 hover:text-purple-700"
          >
            Try again
          </button>
        </div>
      )}

      {/* Coins */}
      {!loading && coins.length > 0 && (
        <div className="divide-y divide-black/5 dark:divide-white/10">
          {coins.map((coin) => {
            const details =
              coinDetails[coin.id as keyof typeof coinDetails];

            if (!details) return null;

            const isPositive = (coin.change24h ?? 0) >= 0;

            return (
              <div
                key={coin.id}
                className="flex items-center justify-between py-4 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-xl font-bold ${details.color}`}
                  >
                    {details.icon}
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-bold">
                      {details.name}
                    </p>

                    <p className="text-xs text-gray-500">
                      {details.symbol}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-sm font-bold tabular-nums">
                    {formatPrice(coin.price)}
                  </p>

                  <div
                    className={`flex items-center justify-end gap-0.5 mt-1 text-xs font-semibold ${
                      isPositive
                        ? "text-emerald-500"
                        : "text-red-500"
                    }`}
                  >
                    {isPositive ? (
                      <ArrowUpRight size={13} />
                    ) : (
                      <ArrowDownRight size={13} />
                    )}

                    {formatChange(coin.change24h)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      {!loading && coins.length > 0 && (
        <div className="mt-3 pt-3 border-t border-black/5 dark:border-white/10 flex items-center justify-between">
          <span className="text-[10px] text-gray-400">
            {lastUpdated
              ? `Updated ${formatDistanceToNow(lastUpdated, {
                  addSuffix: true,
                })}`
              : "Market prices"}
          </span>

          <span className="text-[10px] font-medium text-gray-400">
            Powered by CoinGecko
          </span>
        </div>
      )}

      {!loading && error && coins.length > 0 && (
        <p className="mt-3 text-[11px] text-amber-600">
          Couldn't refresh prices. Showing previously loaded data.
        </p>
      )}
    </section>
  );
}
