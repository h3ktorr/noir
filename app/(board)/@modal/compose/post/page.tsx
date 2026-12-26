
"use client";

import { createPostAction } from "@/actions/createPost";
import EmojiPicker from "@/components/EmojiPicker";
import ImageComp from "@/components/ImageComp";
import { AppContext } from "@/context/AppContext";
import { X, Image as LumineImage, MapPin, Search, LoaderCircle } from "lucide-react";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  useActionState,
} from "react";

type LocationResult = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  countryCode: string;
  region: string;
  timezone: string;
};

type SelectedLocation = {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

const Page = () => {
  const { isCreatePostOpen, closeCreatePost } = useContext(AppContext)!;

  const createPostRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const cursorPositionRef = useRef<number | null>(null);

  const [media, setMedia] = useState<File | null>(null);
  const [desc, setDesc] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [locationOpen, setLocationOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState<LocationResult[]>([]);
  const [selectedLocation, setSelectedLocation] =
    useState<SelectedLocation | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  const [state, formAction, pending] = useActionState(
    createPostAction,
    { success: false, error: false },
  );

  // Insert emoji at the current textarea cursor position.
  const handleEmojiSelect = (emoji: string) => {
    const textarea = textareaRef.current;

    if (!textarea) {
      setDesc((previous) => previous + emoji);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const updatedDesc =
      desc.substring(0, start) + emoji + desc.substring(end);

    cursorPositionRef.current = start + emoji.length;
    setDesc(updatedDesc);
    textarea.focus();
  };

  // Restore the cursor after React updates the textarea value.
  useEffect(() => {
    if (cursorPositionRef.current === null) return;

    const position = cursorPositionRef.current;
    cursorPositionRef.current = null;

    const frame = requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(position, position);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [desc]);

  const handleCreatePostClose = (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>,
  ) => {
    if (e.target === createPostRef.current) {
      closeCreatePost();
    }
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setMedia(e.target.files[0]);
    }
  };

  // Create and clean up media previews.
  useEffect(() => {
    if (!media) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(media);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [media]);

  // Prevent background scrolling while the modal is open.
  useEffect(() => {
    document.body.style.overflow = isCreatePostOpen ? "hidden" : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isCreatePostOpen]);

  // Search locations using the existing Open-Meteo endpoint.
  useEffect(() => {
    const query = locationQuery.trim();

    if (!locationOpen || query.length < 2) {
      setLocationResults([]);
      setLocationLoading(false);
      setLocationError("");
      return;
    }

    const controller = new AbortController();

    const timeout = setTimeout(async () => {
      setLocationLoading(true);
      setLocationError("");

      try {
        const response = await fetch(
          `/api/weather/locations?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Unable to search locations.");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setLocationResults(data.results || []);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLocationResults([]);
          setLocationError("Unable to search locations. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLocationLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [locationQuery, locationOpen]);

  const handleLocationSelect = (place: LocationResult) => {
    const address = [place.region, place.country]
      .filter(Boolean)
      .join(", ");

    setSelectedLocation({
      name: place.name,
      address: address || place.name,
      latitude: place.latitude,
      longitude: place.longitude,
    });

    setLocationOpen(false);
    setLocationQuery("");
    setLocationResults([]);
  };

  const handleRemoveLocation = () => {
    setSelectedLocation(null);
  };

  return (
    <div
      ref={createPostRef}
      onClick={handleCreatePostClose}
      className={
        isCreatePostOpen
          ? "fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 opacity-100 transition-all duration-500 ease-in sm:p-6"
          : "fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/50 p-3 opacity-0 -translate-x-full transition-all duration-500 ease-in"
      }
    >
      <div className="my-auto flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-y-auto rounded-2xl bg-foreground p-3 text-background sm:p-6 md:p-8">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-background/10 px-2 py-3 sm:px-3">
          <h3 className="text-xl font-bold">Create Post</h3>

          <X
            size={20}
            onClick={closeCreatePost}
            className="cursor-pointer rounded-full transition hover:bg-background/10"
          />
        </div>

        <form
          action={formAction}
          className="flex min-w-0 flex-col gap-4 p-2 sm:flex-row sm:gap-5 sm:p-3"
        >
          <ImageComp
            src="assets/profile-3.jpg"
            alt="profile"
            w={48}
            h={48}
            className="mb-4 hidden h-12 w-12 rounded-full sm:block"
          />

          <div className="flex min-w-0 w-full flex-col">
            {/* POST TEXT */}
            <textarea
              ref={textareaRef}
              rows={5}
              name="desc"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              disabled={pending}
              className="w-full min-w-0 resize-none rounded-lg border border-background/30 bg-transparent p-3 text-background outline-none transition focus:border-primary disabled:opacity-60"
              placeholder="What's on your mind?"
            />

            {/* HIDDEN LOCATION FIELDS */}
            {selectedLocation && (
              <>
                <input
                  type="hidden"
                  name="locationName"
                  value={selectedLocation.name}
                />
                <input
                  type="hidden"
                  name="locationAddress"
                  value={selectedLocation.address}
                />
                <input
                  type="hidden"
                  name="locationLatitude"
                  value={selectedLocation.latitude}
                />
                <input
                  type="hidden"
                  name="locationLongitude"
                  value={selectedLocation.longitude}
                />
              </>
            )}

            {/* IMAGE PREVIEW */}
            {media?.type.includes("image") && previewUrl && (
              <div className="relative mt-4 h-40 w-full max-w-60 overflow-hidden rounded-lg">
                <ImageComp
                  src={previewUrl}
                  alt=""
                  w={160}
                  h={160}
                  className="object-cover"
                />

                <X
                  size={18}
                  onClick={() => setMedia(null)}
                  className="absolute right-1 top-1 cursor-pointer rounded-full bg-black/50 p-1 text-white"
                />
              </div>
            )}

            {/* VIDEO PREVIEW */}
            {media?.type.includes("video") && previewUrl && (
              <div className="relative mt-4 w-full max-w-60 overflow-hidden rounded-lg">
                <video
                  src={previewUrl}
                  controls
                  className="block h-auto max-h-60 w-full object-contain"
                />

                <X
                  size={18}
                  onClick={() => setMedia(null)}
                  className="absolute right-1 top-1 cursor-pointer rounded-full bg-black/50 p-1 text-white"
                />
              </div>
            )}

            {/* SELECTED LOCATION */}
            {selectedLocation && (
              <div className="mt-4 flex w-fit max-w-full items-center gap-2 rounded-full border border-background/20 px-3 py-2 text-sm">
                <MapPin size={16} className="shrink-0 text-primary" />

                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {selectedLocation.name}
                  </p>
                  <p className="truncate text-xs text-background/60">
                    {selectedLocation.address}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveLocation}
                  disabled={pending}
                  aria-label="Remove location"
                  className="ml-1 shrink-0 rounded-full p-1 transition hover:bg-background/10"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            {/* TOOLBAR */}
            <div className="mt-2 flex items-center justify-between">
              <div className="relative mt-4 flex items-center gap-1 sm:gap-2">
                {/* MEDIA */}
                <label
                  htmlFor="media-input"
                  title="Add photo or video"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center transition hover:text-primary"
                >
                  <LumineImage className="h-5 w-5 sm:h-6 sm:w-6" />
                </label>

                <input
                  id="media-input"
                  type="file"
                  name="file"
                  accept="image/*,video/*"
                  onChange={handleMediaChange}
                  className="hidden"
                />

                {/* EMOJI PICKER */}
                <EmojiPicker
                  onSelect={handleEmojiSelect}
                  disabled={pending}
                />

                {/* LOCATION PICKER */}
                <button
                  type="button"
                  title="Add location"
                  aria-label="Add location"
                  aria-expanded={locationOpen}
                  disabled={pending}
                  onClick={() => setLocationOpen((previous) => !previous)}
                  className="flex h-10 w-10 items-center justify-center transition hover:text-primary disabled:opacity-50"
                >
                  <MapPin className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>

                {/* LOCATION SEARCH POPOVER */}
                {locationOpen && (
                  <div className="absolute bottom-full left-0 z-[60] mb-3 w-[min(320px,calc(100vw-48px))] rounded-xl border border-background/15 bg-foreground p-3 shadow-xl">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-semibold">
                        Add a location
                      </h4>

                      <button
                        type="button"
                        onClick={() => setLocationOpen(false)}
                        className="rounded-full p-1 transition hover:bg-background/10"
                        aria-label="Close location search"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 rounded-lg border border-background/20 px-3">
                      <Search
                        size={17}
                        className="shrink-0 text-background/50"
                      />

                      <input
                        type="text"
                        value={locationQuery}
                        onChange={(e) => setLocationQuery(e.target.value)}
                        placeholder="Search city or town..."
                        autoFocus
                        className="h-10 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-background/40"
                      />

                      {locationLoading && (
                        <LoaderCircle
                          size={17}
                          className="shrink-0 animate-spin"
                        />
                      )}
                    </div>

                    <div className="mt-2 max-h-52 overflow-y-auto">
                      {locationQuery.trim().length < 2 && (
                        <p className="py-4 text-center text-xs text-background/50">
                          Enter at least 2 characters.
                        </p>
                      )}

                      {locationError && (
                        <p className="py-4 text-center text-xs text-red-400">
                          {locationError}
                        </p>
                      )}

                      {!locationLoading &&
                        !locationError &&
                        locationQuery.trim().length >= 2 &&
                        locationResults.length === 0 && (
                          <p className="py-4 text-center text-xs text-background/50">
                            No locations found.
                          </p>
                        )}

                      {locationResults.map((place) => (
                        <button
                          key={place.id}
                          type="button"
                          onClick={() => handleLocationSelect(place)}
                          className="flex w-full items-start gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-background/10"
                        >
                          <MapPin
                            size={17}
                            className="mt-0.5 shrink-0 text-primary"
                          />

                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">
                              {place.name}
                            </span>

                            <span className="block truncate text-xs text-background/50">
                              {[place.region, place.country]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* POST BUTTON */}
              <button
                type="submit"
                disabled={pending}
                className="ml-auto mt-4 rounded-lg bg-background px-3 py-1 text-foreground transition hover:bg-primary/80 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:py-2"
              >
                {pending ? "Posting..." : "Post"}
              </button>
            </div>

            {/* ACTION FEEDBACK */}
            {state.error && (
              <p className="mt-3 text-sm text-red-400">
                Something went wrong. Please try again.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default Page;
