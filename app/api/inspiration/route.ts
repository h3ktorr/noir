import { NextResponse } from "next/server";

type ZenQuote = {
  q: string;
  a: string;
  date?: string;
};

const FALLBACK_QUOTE = {
  quote: "A leader leads by example, not by force.",
  author: "Sun Tzu",
};

export async function GET() {
  try {
    const response = await fetch("https://zenquotes.io/api/today", {
      headers: {
        Accept: "application/json",
        "User-Agent": "NOIR-Daily-Dashboard",
      },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86400 },
    });

    if (!response.ok) {
      throw new Error(`ZenQuotes request failed: ${response.status}`);
    }

    const data = (await response.json()) as ZenQuote[];

    const quote = data?.[0];

    if (
      !quote ||
      typeof quote.q !== "string" ||
      typeof quote.a !== "string" ||
      quote.a === "zenquotes.io"
    ) {
      throw new Error("Invalid quote response from ZenQuotes.");
    }

    return NextResponse.json(
      {
        quote: quote.q,
        author: quote.a,
        date: quote.date ?? null,
        updatedAt: new Date().toISOString(),
        fallback: false,
      },
      {
        headers: {
          "Cache-Control":
            "public, s-maxage=86400, stale-while-revalidate=172800",
        },
      },
    );
  } catch (error) {
    console.error("Today's Inspiration API error:", error);

    console.warn(
      "Using fallback inspiration because ZenQuotes is unavailable.",
    );

    return NextResponse.json(
      {
        ...FALLBACK_QUOTE,
        date: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString(),
        fallback: true,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
        },
      },
    );
  }
}
