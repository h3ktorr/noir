
"use client";

import { useState } from "react";
import { Smile } from "lucide-react";
import Picker from "emoji-picker-react";

const EmojiPicker = ({
  onSelect,
  disabled = false,
}: {
  onSelect: (emoji: string) => void;
  disabled?: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (emojiData: { emoji: string }) => {
    onSelect(emojiData.emoji);
    setIsOpen(false);
  };

  return (
    <div className="relative flex h-10 shrink-0 items-center justify-center">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        disabled={disabled}
        title="Add emoji"
        aria-label="Add emoji"
        aria-expanded={isOpen}
        className="flex h-10 w-10 items-center justify-center leading-none cursor-pointer disabled:opacity-50"
      >
        <Smile size={22} />
      </button>

      {isOpen && !disabled && (
        <div className="absolute bottom-full left-0 z-50 mb-3">
          <Picker
            onEmojiClick={handleSelect}
            width={320}
            height={400}
            lazyLoadEmojis
            emojiStyle="native"
            previewConfig={{ showPreview: false }}
            searchPlaceholder="Search emojis..."
          />
        </div>
      )}
    </div>
  );
};

export default EmojiPicker;
