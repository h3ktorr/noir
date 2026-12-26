
"use client";

import { AppContext } from "@/context/AppContext";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  useActionState,
  type ChangeEvent,
  type MouseEvent,
} from "react";
import { X, Image as LumineImage, MapPin, Search, LoaderCircle } from "lucide-react";
import ImageComp from "./ImageComp";
import EmojiPicker from "./EmojiPicker";
import { createPostAction } from "@/actions/createPost";
import Image from "next/image";
import { useUser } from "@clerk/nextjs";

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

const CreatePost = () => {
  const { isCreatePostOpen, closeCreatePost } = useContext(AppContext)!;

  const createPostRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);

  const [media, setMedia] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [desc, setDesc] = useState("");

  const [locationSearchOpen, setLocationSearchOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState<LocationResult[]>([]);
  const [selectedLocation, setSelectedLocation] =
    useState<SelectedLocation | null>(null);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");

  const { user } = useUser();

  const [state, formAction, isPending] = useActionState(createPostAction, {
    success: false,
    error: false,
  });

  const handleCreatePostClose = (
    e: MouseEvent<HTMLDivElement>,
  ) => {
    if (e.target === createPostRef.current) {
      closeCreatePost();
    }
  };

  const handleMediaChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (file) {
      setMedia(file);
    }
  };

  // Create and clean up the media preview URL.
  useEffect(() => {
    if (!media) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(media);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [media]);

  // Prevent background scrolling while the composer is open.
  useEffect(() => {
    document.body.style.overflow = isCreatePostOpen ? "hidden" : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isCreatePostOpen]);

  // Reset the composer after a successful post.
  useEffect(() => {
    if (state?.success) {
      closeCreatePost();
      setMedia(null);
      setDesc("");
      setSelectedLocation(null);
      setLocationQuery("");
      setLocationSearchOpen(false);
      setLocationResults([]);

      if (mediaInputRef.current) {
        mediaInputRef.current.value = "";
      }
    }
  }, [state, closeCreatePost]);

  // Search locations using the existing geocoding API.
  useEffect(() => {
    if (!locationSearchOpen || locationQuery.trim().length < 2) {
      setLocationResults([]);
      setIsSearchingLocation(false);
      setLocationError("");
      return;
    }

    const controller = new AbortController();

    const timeout = setTimeout(async () => {
      try {
        setIsSearchingLocation(true);
        setLocationError("");

        const response = await fetch(
          `/api/weather/locations?q=${encodeURIComponent(locationQuery.trim())}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Location search failed.");
        }

        const data = await response.json();

        setLocationResults(data.results || []);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setLocationResults([]);
        setLocationError("Unable to search locations. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingLocation(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [locationQuery, locationSearchOpen]);

  // Insert an emoji at the current textarea cursor position.
  const handleEmojiSelect = (emoji: string) => {
    const textarea = textareaRef.current;

    if (!textarea) {
      setDesc((previous) => previous + emoji);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const updatedDesc =
      desc.slice(0, start) + emoji + desc.slice(end);

    setDesc(updatedDesc);

    requestAnimationFrame(() => {
      textarea.focus();

      const cursorPosition = start + emoji.length;
      textarea.setSelectionRange(cursorPosition, cursorPosition);
    });
  };

  const handleLocationSelect = (place: LocationResult) => {
    const address = [place.region, place.country]
      .filter(Boolean)
      .join(", ");

    setSelectedLocation({
      name: place.name,
      address,
      latitude: place.latitude,
      longitude: place.longitude,
    });

    setLocationSearchOpen(false);
    setLocationQuery("");
    setLocationResults([]);
  };

  const removeLocation = () => {
    setSelectedLocation(null);
    setLocationQuery("");
    setLocationResults([]);
  };

  return (
    <div
      ref={createPostRef}
      onClick={handleCreatePostClose}
      className={
        isCreatePostOpen
          ? "fixed z-50 top-0 self-end w-screen bg-black/50 opacity-100 overflow-auto translate-x-0 transition-all duration-500 ease-in h-screen flex justify-center items-center"
          : "fixed z-50 top-0 self-end w-screen bg-black/50 opacity-0 overflow-hidden -translate-x-full transition-all duration-500 ease-in h-screen flex justify-center items-center"
      }
    >
      <div className="bg-foreground m-auto w-3/4 md:w-[70vw] p-2 md:p-4 sm:px-12 h-10/12 overflow-scroll rounded-2xl flex flex-col text-background">
        <div className="p-4 flex justify-between items-center">
          <h3 className="text-xl font-bold">Create Post</h3>

          <X
            size={20}
            onClick={closeCreatePost}
            className="cursor-pointer"
          />
        </div>

        <form action={formAction} className="sm:flex p-4 sm:gap-6">
          <ImageComp
            src={user?.imageUrl || "assets/profile-3.jpg"}
            alt="profile"
            w={48}
            h={48}
            className="w-12 h-12 rounded-full mb-4 hidden sm:block"
          />

          <div className="w-full flex flex-col">
            <textarea
              ref={textareaRef}
              rows={5}
              name="desc"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              maxLength={280}
              className="w-full p-2 rounded-lg text-background border border-background resize-none"
              placeholder="What's on your mind?"
            />

            <div className="text-right text-xs opacity-60 mt-1">
              {desc.length}/280
            </div>

            {/* Hidden location fields submitted with the post */}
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

            {/* Selected location */}
            {selectedLocation && (
              <div className="mt-3 flex items-center gap-2 w-fit max-w-full rounded-lg border border-background/30 px-3 py-2">
                <MapPin size={17} className="shrink-0 text-primary" />

                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {selectedLocation.name}
                  </p>

                  <p className="text-xs opacity-60 truncate">
                    {selectedLocation.address}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={removeLocation}
                  className="ml-2 shrink-0 opacity-70 hover:opacity-100"
                  aria-label="Remove location"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Location search */}
            {locationSearchOpen && !selectedLocation && (
              <div className="mt-3 rounded-lg border border-background/30 p-3">
                <div className="flex items-center gap-2">
                  <Search size={17} className="shrink-0 opacity-60" />

                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="Search for a city or location..."
                    className="w-full bg-transparent outline-none text-sm"
                    autoFocus
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setLocationSearchOpen(false);
                      setLocationQuery("");
                      setLocationResults([]);
                    }}
                    aria-label="Close location search"
                  >
                    <X size={17} />
                  </button>
                </div>

                {isSearchingLocation && (
                  <div className="flex items-center gap-2 mt-3 text-sm opacity-60">
                    <LoaderCircle size={15} className="animate-spin" />
                    Searching locations...
                  </div>
                )}

                {locationError && (
                  <p className="text-sm text-red-400 mt-3">
                    {locationError}
                  </p>
                )}

                {!isSearchingLocation &&
                  !locationError &&
                  locationQuery.trim().length >= 2 &&
                  locationResults.length === 0 && (
                    <p className="text-sm opacity-60 mt-3">
                      No locations found.
                    </p>
                  )}

                {locationResults.length > 0 && (
                  <div className="mt-2 max-h-48 overflow-y-auto">
                    {locationResults.map((place) => (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => handleLocationSelect(place)}
                        className="w-full text-left flex items-start gap-3 p-2 rounded-md hover:bg-background/10 transition"
                      >
                        <MapPin
                          size={16}
                          className="mt-1 shrink-0 opacity-60"
                        />

                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            {place.name}
                          </span>

                          <span className="block text-xs opacity-60">
                            {[place.region, place.country]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {locationQuery.trim().length < 2 && (
                  <p className="text-xs opacity-50 mt-3">
                    Enter at least two characters to search.
                  </p>
                )}
              </div>
            )}

            {/* Image preview */}
            {media?.type.includes("image") && previewUrl && (
              <div className="relative rounded overflow-hidden mt-4 w-40 h-40">
                <Image
                  src={previewUrl}
                  alt=""
                  fill
                  className="object-cover"
                />

                <button
                  type="button"
                  onClick={() => {
                    setMedia(null);
                    if (mediaInputRef.current) {
                      mediaInputRef.current.value = "";
                    }
                  }}
                  className="absolute top-1 right-1 cursor-pointer bg-black/50 rounded-full p-1 text-white"
                  aria-label="Remove image"
                >
                  <X size={18} />
                </button>
              </div>
            )}

            {/* Video preview */}
            {media?.type.includes("video") && previewUrl && (
              <div className="w-40 h-fit relative rounded overflow-hidden mt-4">
                <video
                  src={previewUrl}
                  controls
                  className="object-cover"
                />

                <button
                  type="button"
                  onClick={() => {
                    setMedia(null);
                    if (mediaInputRef.current) {
                      mediaInputRef.current.value = "";
                    }
                  }}
                  className="absolute top-1 right-1 cursor-pointer bg-black/50 rounded-full p-1 text-white"
                  aria-label="Remove video"
                >
                  <X size={18} />
                </button>
              </div>
            )}

            {/* Toolbar */}
            <div className="mt-2 flex justify-between items-center gap-2">
              <div className="mt-4 flex items-center gap-1 sm:gap-2">
                <label
                  htmlFor="media-input"
                  className="flex h-10 w-10 items-center justify-center cursor-pointer hover:text-primary transition"
                  title="Add image or video"
                >
                  <LumineImage className="w-5 sm:w-6" />
                </label>

                <input
                  ref={mediaInputRef}
                  id="media-input"
                  type="file"
                  name="file"
                  accept="image/*,video/*"
                  onChange={handleMediaChange}
                  className="hidden"
                />

                <EmojiPicker
                  onSelect={handleEmojiSelect}
                  disabled={isPending}
                />

                <button
                  type="button"
                  onClick={() => {
                    setLocationSearchOpen((previous) => !previous);
                    setLocationQuery("");
                    setLocationResults([]);
                  }}
                  disabled={isPending || !!selectedLocation}
                  title="Add location"
                  aria-label="Add location"
                  className="flex h-10 w-10 items-center justify-center cursor-pointer hover:text-primary transition disabled:opacity-40"
                >
                  <MapPin className="w-5 sm:w-6" />
                </button>
              </div>

              <button
                type="submit"
                className="mt-4 ml-auto bg-background text-foreground px-3 sm:px-4 py-1 sm:py-2 rounded-lg hover:bg-primary/80 transition disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isPending}
              >
                {isPending ? "Posting..." : "Post"}
              </button>
            </div>

            {state?.error && (
              <span className="text-red-300 p-4">
                Something went wrong
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
