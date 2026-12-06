import { NextRequest, NextResponse } from "next/server";
import { isIP } from "node:net";

type GeoLocation = {
  city?: string;
  region?: string;
  country_name?: string;
  latitude?: number;
  longitude?: number;
};

type IpWhoResponse = {
  success: boolean;
  message?: string;
  city?: string;
  region?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
};

function isPublicIPv4(ip: string): boolean {
  if (isIP(ip) !== 4) return false;

  const [a, b, c] = ip.split(".").map(Number);

  if (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  ) {
    return false;
  }

  return true;
}

function isPublicIPv6(ip: string): boolean {
  if (isIP(ip) !== 6) return false;

  const normalized = ip.toLowerCase();

  // Handle IPv4-mapped IPv6 addresses.
  if (normalized.startsWith("::ffff:")) {
    const mappedIPv4 = normalized.slice(7);
    return isPublicIPv4(mappedIPv4);
  }

  // Global unicast IPv6 addresses currently use the 2000::/3 range.
  const firstGroup = parseInt(normalized.split(":")[0] || "0", 16);

  return firstGroup >= 0x2000 && firstGroup <= 0x3fff;
}

function isPublicIp(ip: string): boolean {
  return isPublicIPv4(ip) || isPublicIPv6(ip);
}

function getClientIp(request: NextRequest): string | null {
  const forwardedFor = request.headers.get("x-forwarded-for");

  const forwardedIps =
    forwardedFor
      ?.split(",")
      .map((ip) => ip.trim())
      .filter(isPublicIp) || [];

  const isHeroku = Boolean(process.env.DYNO);

  if (isHeroku && forwardedIps.length > 0) {
    // Heroku appends the originating client IP to the right.
    return forwardedIps[forwardedIps.length - 1];
  }

  // For other hosting environments, use the first valid public IP.
  if (forwardedIps.length > 0) {
    return forwardedIps[0];
  }

  const realIp = request.headers.get("x-real-ip")?.trim();

  if (realIp && isPublicIp(realIp)) {
    return realIp;
  }

  return null;
}

function isValidCoordinates(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
}

export async function GET(request: NextRequest) {
  try {
    const headers = request.headers;
    let location: GeoLocation | null = null;

    // 1. Manually selected location takes priority.
    const requestedLatitude = request.nextUrl.searchParams.get("lat");
    const requestedLongitude = request.nextUrl.searchParams.get("lon");
    const requestedCity = request.nextUrl.searchParams.get("city");
    const requestedCountry = request.nextUrl.searchParams.get("country");

    if (requestedLatitude !== null && requestedLongitude !== null) {
      const latitude = Number(requestedLatitude);
      const longitude = Number(requestedLongitude);

      if (!isValidCoordinates(latitude, longitude)) {
        return NextResponse.json(
          { error: "Invalid location coordinates." },
          { status: 400 },
        );
      }

      location = {
        city: requestedCity || undefined,
        country_name: requestedCountry || undefined,
        latitude,
        longitude,
      };
    }

    // 2. Use Vercel geolocation when available.
    if (!location) {
      const vercelLat = headers.get("x-vercel-ip-latitude");
      const vercelLon = headers.get("x-vercel-ip-longitude");

      if (vercelLat && vercelLon) {
        const latitude = Number(vercelLat);
        const longitude = Number(vercelLon);

        if (isValidCoordinates(latitude, longitude)) {
          location = {
            city: headers.get("x-vercel-ip-city") || undefined,
            region: headers.get("x-vercel-ip-country-region") || undefined,
            country_name: headers.get("x-vercel-ip-country") || undefined,
            latitude,
            longitude,
          };
        }
      }
    }

    // 3. Fall back to public IP geolocation.
    if (!location) {
      const publicIp = getClientIp(request);

      const geoUrl = publicIp
        ? `https://ipwho.is/${encodeURIComponent(publicIp)}`
        : "https://ipwho.is/";

      const geoResponse = await fetch(geoUrl, {
        next: { revalidate: 3600 },
      });

      if (!geoResponse.ok) {
        throw new Error("IP geolocation service is unavailable.");
      }

      const geoData = (await geoResponse.json()) as IpWhoResponse;

      if (!geoData.success) {
        throw new Error(
          geoData.message || "Unable to determine your location.",
        );
      }

      const latitude = Number(geoData.latitude);
      const longitude = Number(geoData.longitude);

      if (!isValidCoordinates(latitude, longitude)) {
        throw new Error("Invalid geolocation coordinates.");
      }

      location = {
        city: geoData.city,
        region: geoData.region,
        country_name: geoData.country,
        latitude,
        longitude,
      };
    }

    // 4. Fetch current weather from Open-Meteo.
    const weatherParams = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      current: [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "is_day",
        "weather_code",
        "wind_speed_10m",
      ].join(","),
      timezone: "auto",
    });

    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?${weatherParams}`,
      { cache: "no-store" },
    );

    if (!weatherResponse.ok) {
      throw new Error("Unable to retrieve weather information.");
    }

    const weatherData = await weatherResponse.json();

    if (!weatherData.current) {
      throw new Error("Weather data is unavailable.");
    }

    return NextResponse.json({
      location: {
        city: location.city || location.region || "Your location",
        region: location.region,
        country: location.country_name,
      },
      current: weatherData.current,
      timezone: weatherData.timezone,
    });
  } catch (error) {
    console.error("Weather API error:", error);

    return NextResponse.json(
      { error: "Unable to load weather information." },
      { status: 503 },
    );
  }
}
