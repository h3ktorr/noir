import { NextResponse } from "next/server";

type CoinGeckoCoin = {
  usd?: number;
  usd_24h_change?: number;
  last_updated_at?: number;
};

type CoinGeckoResponse = {
  bitcoin?: CoinGeckoCoin;
  ethereum?: CoinGeckoCoin;
  solana?: CoinGeckoCoin;
};

export async function GET() {
  try {
    const apiKey = process.env.COINGECKO_API_KEY;

    if (!apiKey) {
      console.error("COINGECKO_API_KEY is not configured.");

      return NextResponse.json(
        { error: "Crypto market service is not configured." },
        { status: 500 },
      );
    }

    const params = new URLSearchParams({
      ids: "bitcoin,ethereum,solana",
      vs_currencies: "usd",
      include_24hr_change: "true",
      include_last_updated_at: "true",
    });

    const response = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?${params}`,
      {
        headers: {
          "x-cg-demo-api-key": apiKey,
          accept: "application/json",
        },
        next: { revalidate: 60 },
      },
    );

    if (!response.ok) {
      const responseText = await response.text();

      console.error("CoinGecko request failed:", response.status, responseText);

      throw new Error("Unable to retrieve cryptocurrency prices.");
    }

    const data = (await response.json()) as CoinGeckoResponse;

    const coins = [
      { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
      { id: "ethereum", symbol: "ETH", name: "Ethereum" },
      { id: "solana", symbol: "SOL", name: "Solana" },
    ].map((coin) => {
      const marketData = data[coin.id as keyof CoinGeckoResponse];

      if (!marketData || typeof marketData.usd !== "number") {
        throw new Error(`Missing price data for ${coin.name}.`);
      }

      return {
        ...coin,
        price: marketData.usd,
        change24h: marketData.usd_24h_change ?? null,
        lastUpdatedAt: marketData.last_updated_at ?? null,
      };
    });

    return NextResponse.json(
      {
        coins,
        updatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      },
    );
  } catch (error) {
    console.error("Crypto API error:", error);

    return NextResponse.json(
      { error: "Unable to load cryptocurrency prices right now." },
      { status: 503 },
    );
  }
}
