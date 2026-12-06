import { NextResponse } from "next/server";

type NewsDataArticle = {
  id: string;
  title: string;
  meta_description?: string | null;
  url: string;
  published_at?: string | null;
  source?: {
    name?: string | null;
  } | null;
  media?: {
    image_url?: string | null;
  } | null;
};

type NewsDataResponse = {
  status: string;
  results?: NewsDataArticle[];
  message?: string;
};

export async function GET() {
  try {
    const apiKey = process.env.NEWSDATA_API_KEY;

    if (!apiKey) {
      console.error("NEWSDATA_API_KEY is not configured.");

      return NextResponse.json(
        { error: "News service is not configured." },
        { status: 500 },
      );
    }

    const params = new URLSearchParams({
      apikey: apiKey,
      language: "en",
      exclude_category: "technology",
      size: "3",
      sort: "pubdatedesc",
      remove_duplicate: "1",
    });

    const response = await fetch(`https://newsdata.io/api/2/news?${params}`, {
      next: { revalidate: 900 },
    });

    if (!response.ok) {
      const responseText = await response.text();

      console.error(
        "NewsData.io request failed:",
        response.status,
        responseText,
      );

      throw new Error("Unable to retrieve headlines.");
    }

    const data = (await response.json()) as NewsDataResponse;

    if (data.status !== "success" || !Array.isArray(data.results)) {
      console.error("NewsData.io response:", data);

      throw new Error(data.message || "Invalid news response.");
    }

    const articles = data.results
      .filter((article) => article.title && article.url)
      .map((article) => ({
        id: article.id,
        title: article.title,
        description: article.meta_description || "",
        url: article.url,
        imageUrl: article.media?.image_url || null,
        source: article.source?.name || "News source",
        publishedAt: article.published_at || null,
      }));

    return NextResponse.json(
      { articles },
      {
        headers: {
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
        },
      },
    );
  } catch (error) {
    console.error("News API error:", error);

    return NextResponse.json(
      { error: "Unable to load headlines right now." },
      { status: 503 },
    );
  }
}
