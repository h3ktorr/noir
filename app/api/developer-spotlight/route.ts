import { NextResponse } from "next/server";

type GitHubSearchUser = {
  login: string;
  avatar_url: string;
  html_url: string;
};

type GitHubUser = {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  followers: number;
  following: number;
  public_repos: number;
  location: string | null;
};

type GitHubSearchResponse = {
  items: GitHubSearchUser[];
};

export async function GET() {
  try {
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "NOIR-Daily-Dashboard",
    };

    // Discover developers with established GitHub profiles.
    const searchResponse = await fetch(
      "https://api.github.com/search/users?q=type:user+followers:%3E500+repos:%3E5&sort=joined&order=desc&per_page=3",
      {
        headers,
        next: { revalidate: 21600 },
      },
    );

    if (!searchResponse.ok) {
      throw new Error(`GitHub search failed: ${searchResponse.status}`);
    }

    const searchData = (await searchResponse.json()) as GitHubSearchResponse;

    if (!searchData.items?.length) {
      throw new Error("No developers found.");
    }

    // Retrieve complete profile information for each developer.
    const developers = await Promise.all(
      searchData.items.map(async (user) => {
        const response = await fetch(
          `https://api.github.com/users/${encodeURIComponent(user.login)}`,
          {
            headers,
            next: { revalidate: 21600 },
          },
        );

        if (!response.ok) {
          throw new Error(`Unable to retrieve ${user.login}'s profile.`);
        }

        const profile = (await response.json()) as GitHubUser;

        return {
          username: profile.login,
          name: profile.name,
          avatar: profile.avatar_url,
          profileUrl: profile.html_url,
          bio: profile.bio,
          followers: profile.followers,
          following: profile.following,
          publicRepos: profile.public_repos,
          location: profile.location,
        };
      }),
    );

    return NextResponse.json(
      {
        developers,
        updatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control":
            "public, s-maxage=21600, stale-while-revalidate=43200",
        },
      },
    );
  } catch (error) {
    console.error("Developer Spotlight API error:", error);

    return NextResponse.json(
      {
        error: "Unable to load developer profiles right now.",
      },
      { status: 503 },
    );
  }
}
