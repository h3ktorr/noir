
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@imagekit/next";
import { X, ImagePlus, Upload } from "lucide-react";
import { createStory } from "@/actions/createStory";

type CreateStoryProps = {
  onClose: () => void;
};

type Visibility = "PUBLIC" | "FOLLOWERS";

export default function CreateStory({ onClose }: CreateStoryProps) {
  const router = useRouter();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<Visibility>("FOLLOWERS");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Prevent the homepage from scrolling while the modal is open.
  useEffect(() => {
    const body = document.body;
    const html = document.documentElement;

    const previousBodyOverflow = body.style.overflow;
    const previousHtmlOverflow = html.style.overflow;

    body.classList.add("create-story-open");

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    return () => {
      body.classList.remove("create-story-open");

      body.style.overflow = previousBodyOverflow;
      html.style.overflow = previousHtmlOverflow;
    };
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setError("");

    const isImage = selectedFile.type.startsWith("image/");
    const isVideo = selectedFile.type.startsWith("video/");

    if (!isImage && !isVideo) {
      setError("Please select an image or video.");
      return;
    }

    const maxSize = isImage ? 10 * 1024 * 1024 : 50 * 1024 * 1024;

    if (selectedFile.size > maxSize) {
      setError(
        isImage
          ? "Images must be 10 MB or smaller."
          : "Videos must be 50 MB or smaller."
      );
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please select an image or video first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const authResponse = await fetch("/api/upload-auth");

      if (!authResponse.ok) {
        throw new Error("Unable to authenticate your upload.");
      }

      const { signature, expire, token, publicKey } =
        await authResponse.json();

      const uploadResponse = await upload({
        signature,
        expire,
        token,
        publicKey,
        file,
        fileName: file.name,
        folder: "/stories",
      });

      const mediaType = file.type.startsWith("image/")
        ? "IMAGE"
        : "VIDEO";

      const mediaUrl = uploadResponse.filePath;

      if (!mediaUrl) {
        throw new Error("ImageKit did not return a media file path.");
      }

      const result = await createStory(
        mediaUrl,
        mediaType,
        visibility
      );

      if (!result.success) {
        throw new Error(result.message);
      }

      router.refresh();
      onClose();
    } catch (error) {
      console.error("Story upload failed:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong while uploading your story."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="
        fixed inset-0 z-60
        flex items-center justify-center
        bg-black/70
        p-3 sm:p-4
        pt-[max(0.75rem,env(safe-area-inset-top))]
        pb-[max(0.75rem,env(safe-area-inset-bottom))]
      "
      onClick={onClose}
    >
      <div
        className="
          w-full max-w-lg
          max-h-full
          overflow-y-auto
          rounded-2xl
          bg-background text-foreground
          p-4 sm:p-5
          space-y-4 sm:space-y-5
        "
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-semibold">
            Create Story
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className="
              shrink-0
              p-2 -mr-2
              rounded-full
              hover:bg-muted
              transition-colors
              disabled:opacity-50
            "
          >
            <X size={22} className="sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* MEDIA SELECTION AND PREVIEW */}
        <label
          className="
            flex flex-col items-center justify-center
            gap-3
            border-2 border-dashed
            rounded-xl
            p-4 sm:p-6
            cursor-pointer
            min-h-44 sm:min-h-48
            w-full
          "
        >
          {preview ? (
            file?.type.startsWith("video/") ? (
              <video
                src={preview}
                controls
                className="
                  w-full
                  max-h-[35dvh] sm:max-h-64
                  rounded-lg
                  object-contain
                "
              />
            ) : (
              <img
                src={preview}
                alt="Story preview"
                className="
                  max-w-full
                  max-h-[35dvh] sm:max-h-64
                  rounded-lg
                  object-contain
                "
              />
            )
          ) : (
            <>
              <ImagePlus
                size={36}
                className="sm:w-10 sm:h-10"
              />

              <span className="text-sm sm:text-base text-center">
                Select an image or video
              </span>

              <span className="text-xs sm:text-sm text-muted-foreground text-center">
                Image: up to 10 MB · Video: up to 50 MB
              </span>
            </>
          )}

          <input
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleFileChange}
            disabled={loading}
          />
        </label>

        {/* VISIBILITY */}
        <div className="space-y-2">
          <p className="font-medium text-sm sm:text-base">
            Who can view your story?
          </p>

          <select
            value={visibility}
            onChange={(event) =>
              setVisibility(event.target.value as Visibility)
            }
            disabled={loading}
            className="
              w-full
              rounded-lg border
              bg-background
              p-3
              text-sm sm:text-base
              outline-none
              focus:ring-2 focus:ring-primary/30
              disabled:opacity-50
            "
          >
            <option value="FOLLOWERS">Followers Only</option>
            <option value="PUBLIC">Public</option>
          </select>
        </div>

        {/* ERROR */}
        {error && (
          <p className="text-sm text-red-500" role="alert">
            {error}
          </p>
        )}

        {/* UPLOAD BUTTON */}
        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || loading}
          className="
            w-full
            flex items-center justify-center gap-2
            rounded-lg
            bg-primary text-primary-foreground
            p-3
            text-sm sm:text-base
            font-medium
            transition-opacity
            disabled:opacity-50
          "
        >
          <Upload size={18} />
          {loading ? "Uploading..." : "Share Story"}
        </button>
      </div>
    </div>
  );
}
