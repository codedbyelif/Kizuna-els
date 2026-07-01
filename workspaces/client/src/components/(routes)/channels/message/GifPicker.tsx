"use client";

import { useState } from "react";
import Image from "next/image";
import { Film, Search, Loader2 } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTenor } from "@/hooks/useTenor";
import { useTranslation } from "@/hooks/useTranslation";

interface GifPickerProps {
  /** called with the chosen GIF's url; the parent sends it as a message */
  onSelect: (url: string) => void;
}

/**
 * GIF picker button + popover. Searches Tenor and lets the user pick a GIF,
 * which is then sent as a remote image URL in the chat.
 */
export default function GifPicker({ onSelect }: GifPickerProps) {
  const translation = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { gifs, loading, error, missingKey } = useTenor(query);

  const pick = (url: string) => {
    onSelect(url);
    setOpen(false);
    setQuery("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          title={translation("GIF")}
          className="size-9 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
        >
          <Film className="size-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="top"
        className="w-80 p-2"
      >
        <div className="relative mb-2">
          <Search
            size={16}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={translation("Search GIFs")}
            className="pl-8"
          />
        </div>

        {missingKey ? (
          <p className="px-2 py-8 text-center text-sm text-muted-foreground">
            {translation("Set NEXT_PUBLIC_TENOR_API_KEY to enable GIF search.")}
          </p>
        ) : (
          <div className="h-72 overflow-y-auto">
            {loading && gifs.length === 0 ? (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <Loader2 className="animate-spin" />
              </div>
            ) : error ? (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                {translation("Failed to load GIFs")}
              </p>
            ) : gifs.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                {translation("No GIFs found.")}
              </p>
            ) : (
              <div className="columns-2 gap-2 [&>button]:mb-2">
                {gifs.map((gif) => (
                  <button
                    key={gif.id}
                    type="button"
                    onClick={() => pick(gif.url)}
                    className="block w-full overflow-hidden rounded-md ring-offset-background transition hover:ring-2 hover:ring-primary focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={gif.preview}
                      alt={gif.description}
                      loading="lazy"
                      className="w-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="mt-1 text-center text-[10px] text-muted-foreground">
          {translation("Powered by Tenor")}
        </p>
      </PopoverContent>
    </Popover>
  );
}
