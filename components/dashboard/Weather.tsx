
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  RefreshCw,
  Sun,
  Wind,
  MapPin,
  Search,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type WeatherData = {
  location: {
    city: string;
    region?: string;
    country?: string;
  };
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  timezone: string;
};

type WeatherCondition = {
  description: string;
  icon: LucideIcon;
};

type WeatherLocation = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  countryCode: string;
  region: string;
  timezone: string;
};

function getWeatherCondition(
  code: number,
  isDay: number
): WeatherCondition {
  if (code === 0) {
    return {
      description: isDay ? "Clear sky" : "Clear night",
      icon: isDay ? Sun : Cloud,
    };
  }

  if (code === 1) {
    return {
      description: "Mainly clear",
      icon: isDay ? CloudSun : Cloud,
    };
  }

  if (code === 2) {
    return {
      description: "Partly cloudy",
      icon: CloudSun,
    };
  }

  if (code === 3) {
    return {
      description: "Overcast",
      icon: Cloud,
    };
  }

  if ([45, 48].includes(code)) {
    return {
      description: "Foggy",
      icon: CloudFog,
    };
  }

  if ([51, 53, 55, 56, 57].includes(code)) {
    return {
      description: "Drizzle",
      icon: CloudDrizzle,
    };
  }

  if ([61, 63, 65, 66, 67].includes(code)) {
    return {
      description: "Rain",
      icon: CloudRain,
    };
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return {
      description: "Snow",
      icon: CloudSnow,
    };
  }

  if ([80, 81, 82].includes(code)) {
    return {
      description: "Rain showers",
      icon: CloudRain,
    };
  }

  if ([95, 96, 99].includes(code)) {
    return {
      description: "Thunderstorm",
      icon: CloudLightning,
    };
  }

  return {
    description: "Variable conditions",
    icon: Cloud,
  };
}

const Weather = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [refreshing, setRefreshing] = useState(false);

  const [selectedLocation, setSelectedLocation] =
    useState<WeatherLocation | null>(null);

  const [locationReady, setLocationReady] = useState(false);

  const [showLocationSearch, setShowLocationSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [locationResults, setLocationResults] =
    useState<WeatherLocation[]>([]);

  const [searchingLocations, setSearchingLocations] = useState(false);
  const [searchError, setSearchError] = useState("");

  const fetchWeather = useCallback(
   async (location?: WeatherLocation | null) => {
     try {
       setRefreshing(true);
       setError(null);

       const params = new URLSearchParams();

       if (location) {
         params.set("lat", String(location.latitude));
         params.set("lon", String(location.longitude));
         params.set("city", location.name);
         params.set("country", location.country);
       }

       const response = await fetch(
         `/api/weather${params.size ? `?${params}` : ""}`,
         { cache: "no-store" }
       );

       if (!response.ok) {
         throw new Error("Weather information is currently unavailable.");
       }

       const data: WeatherData = await response.json();

       setWeather(data);
       setLastUpdated(new Date());
     } catch (err) {
       console.error("Weather fetch error:", err);

       setError(
         err instanceof Error
           ? err.message
           : "Unable to load weather."
       );
     } finally {
       setLoading(false);
       setRefreshing(false);
     }
   },
   []
 );

  useEffect(() => {
    try {
      const savedLocation = localStorage.getItem(
        "noir-weather-location"
      );

      if (savedLocation) {
        const parsed = JSON.parse(savedLocation) as WeatherLocation;

        if (
          Number.isFinite(parsed.latitude) &&
          Number.isFinite(parsed.longitude) &&
          parsed.name
        ) {
          setSelectedLocation(parsed);
        }
      }
    } catch {
      localStorage.removeItem("noir-weather-location");
    }

    setLocationReady(true);
  }, []);

  useEffect(() => {
    if (!locationReady) return;

    void fetchWeather(selectedLocation);

    const interval = window.setInterval(() => {
      void fetchWeather(selectedLocation);
    }, 15 * 60 * 1000);

    return () => window.clearInterval(interval);
  }, [fetchWeather, locationReady, selectedLocation]);

  useEffect(() => {
    const query = searchQuery.trim();

    if (query.length < 2) {
      setLocationResults([]);
      setSearchingLocations(false);
      setSearchError("");
      return;
    }

    let active = true;

    const timeout = window.setTimeout(async () => {
      try {
        setSearchingLocations(true);
        setSearchError("");

        const response = await fetch(
          `/api/weather/locations?q=${encodeURIComponent(query)}`
        );

        if (!response.ok) {
          throw new Error("Unable to search locations.");
        }

        const data = await response.json();

        if (active) {
          setLocationResults(data.results || []);
        }
      } catch {
        if (active) {
          setSearchError("Unable to search locations. Try again.");
          setLocationResults([]);
        }
      } finally {
        if (active) {
          setSearchingLocations(false);
        }
      }
    }, 400);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [searchQuery]);

  if (loading) {
    return (
      <div className="w-full rounded-2xl border border-black/5 bg-white/80 dark:bg-zinc-900 p-5 animate-pulse">
        <div className="h-5 w-24 rounded bg-gray-200 dark:bg-zinc-700" />

        <div className="mt-6 h-12 w-32 rounded bg-gray-200 dark:bg-zinc-700" />

        <div className="mt-4 h-4 w-40 rounded bg-gray-200 dark:bg-zinc-700" />

        <div className="mt-8 flex gap-6">
          <div className="h-5 w-24 rounded bg-gray-200 dark:bg-zinc-700" />
          <div className="h-5 w-24 rounded bg-gray-200 dark:bg-zinc-700" />
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="w-full rounded-2xl border border-black/5 bg-white/80 dark:bg-zinc-900 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg">Weather</h2>

          <button
            onClick={() => void fetchWeather(selectedLocation)}
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition"
            aria-label="Retry loading weather"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
        </div>

        <p className="text-sm text-gray-500 mt-4">
          {error || "Weather information unavailable."}
        </p>
      </div>
    );
  }

  const condition = getWeatherCondition(
    weather.current.weather_code,
    weather.current.is_day
  );

  const WeatherIcon = condition.icon;

  const selectLocation = (location: WeatherLocation) => {
    localStorage.setItem(
      "noir-weather-location",
      JSON.stringify(location)
    );

    setSelectedLocation(location);
    setShowLocationSearch(false);
    setSearchQuery("");
    setLocationResults([]);
  };

  return (
    <section className="w-full rounded-2xl border border-black/5 dark:border-white/10 bg-white/80 dark:bg-zinc-900 p-5 shadow-sm">
      {/* Header */}
      
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Weather</h2>

          <p className="text-xs text-gray-500 mt-1">
            Current conditions
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowLocationSearch((prev) => !prev)}
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition"
            aria-label="Change weather location"
            title="Change location"
          >
            <MapPin size={17} className="text-gray-500" />
          </button>

          <button
            onClick={() => void fetchWeather(selectedLocation)}
            disabled={refreshing}
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition disabled:opacity-50"
            aria-label="Refresh weather"
            title="Refresh weather"
          >
            <RefreshCw
              size={16}
              className={`text-gray-500 transition-transform ${
                refreshing ? "animate-spin" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {showLocationSearch && (
        <div className="mt-4 relative">
          <div className="flex items-center gap-2 border border-black/10 dark:border-white/10 rounded-xl px-3">
            <Search size={16} className="text-gray-400 shrink-0" />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city or country..."
              autoFocus
              className="w-full py-3 bg-transparent outline-none text-sm"
            />

            <button
              onClick={() => {
                setShowLocationSearch(false);
                setSearchQuery("");
                setLocationResults([]);
              }}
              aria-label="Close location search"
            >
              <X size={16} className="text-gray-400" />
            </button>
          </div>

          <div className="mt-2">
            {searchingLocations && (
              <p className="text-xs text-gray-500 p-3">
                Searching locations...
              </p>
            )}

            {searchError && (
              <p className="text-xs text-red-500 p-3">
                {searchError}
              </p>
            )}

            {!searchingLocations &&
              !searchError &&
              searchQuery.trim().length >= 2 &&
              locationResults.length === 0 && (
                <p className="text-xs text-gray-500 p-3">
                  No locations found.
                </p>
              )}

            {locationResults.length > 0 && (
              <div className="border border-black/10 dark:border-white/10 rounded-xl overflow-hidden">
                {locationResults.map((place) => (
                  <button
                    key={place.id}
                    onClick={() => selectLocation(place)}
                    className="w-full flex items-center gap-3 text-left p-3 hover:bg-black/5 dark:hover:bg-white/5 transition"
                  >
                    <MapPin
                      size={16}
                      className="text-gray-400 shrink-0"
                    />

                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {place.name}
                      </p>

                      <p className="text-xs text-gray-500 truncate">
                        {[place.region, place.country]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main weather information */}
      <div className="flex items-center justify-between mt-6">
        <div>
          <h3 className="text-5xl font-semibold tracking-tight tabular-nums">
            {Math.round(weather.current.temperature_2m)}°
          </h3>

          <p className="text-sm font-medium mt-2">
            {condition.description}
          </p>

          <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-2">
            <span>{weather.location.city}</span>

            {weather.location.country && (
              <>
                <span>·</span>
                <span>{weather.location.country}</span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-violet-100 dark:bg-violet-950/40 p-4">
          <WeatherIcon
            size={52}
            strokeWidth={1.5}
            className="text-violet-600 dark:text-violet-400"
          />
        </div>
      </div>

      {/* Weather details */}
      <div className="grid grid-cols-2 gap-4 border-t border-black/5 dark:border-white/10 mt-6 pt-5">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-blue-50 dark:bg-blue-950/40 p-2">
            <Droplets size={17} className="text-blue-500" />
          </div>

          <div>
            <p className="text-xs text-gray-500">Humidity</p>

            <p className="text-sm font-semibold">
              {weather.current.relative_humidity_2m}%
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-full bg-sky-50 dark:bg-sky-950/40 p-2">
            <Wind size={17} className="text-sky-500" />
          </div>

          <div>
            <p className="text-xs text-gray-500">Wind</p>

            <p className="text-sm font-semibold">
              {Math.round(weather.current.wind_speed_10m)} km/h
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-between items-center mt-5 pt-3 border-t border-black/5 dark:border-white/10">
        <p className="text-xs text-gray-400">
          Feels like {Math.round(weather.current.apparent_temperature)}°
        </p>

        <p className="text-xs text-gray-400">
          {lastUpdated
            ? lastUpdated.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : ""}
        </p>
      </div>
    </section>
  );
};

export default Weather;
