import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.get("q")?.trim();

    if (!query || query.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const params = new URLSearchParams({
      name: query,
      count: "8",
      language: "en",
      format: "json",
    });

    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?${params}`,
      {
        next: { revalidate: 3600 },
      },
    );

    if (!response.ok) {
      throw new Error("Location search failed.");
    }

    const data = await response.json();

    const results = (data.results || []).map(
      (place: {
        id: number;
        name: string;
        latitude: number;
        longitude: number;
        country?: string;
        country_code?: string;
        admin1?: string;
        timezone?: string;
      }) => ({
        id: place.id,
        name: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
        country: place.country || "",
        countryCode: place.country_code || "",
        region: place.admin1 || "",
        timezone: place.timezone || "",
      }),
    );

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Location search error:", error);

    return NextResponse.json(
      { error: "Unable to search for locations." },
      { status: 503 },
    );
  }
}
