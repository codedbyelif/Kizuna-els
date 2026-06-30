"use client";

import { useEffect, useRef, useState } from "react";

export interface TenorGif {
  id: string;
  /** full-size GIF url (what gets sent in the message) */
  url: string;
  /** smaller preview url for the grid */
  preview: string;
  description: string;
}

const TENOR_KEY = process.env.NEXT_PUBLIC_TENOR_API_KEY || "";
// The public demo key only works against the legacy v1 endpoint; a real
// Google Cloud key uses v2. Pick the endpoint accordingly.
const IS_DEMO_KEY = TENOR_KEY === "LIVDSRZULELA";
const BASE = IS_DEMO_KEY
  ? "https://g.tenor.com/v1"
  : "https://tenor.googleapis.com/v2";

const LIMIT = 24;

/* eslint-disable @typescript-eslint/no-explicit-any */
function normalize(results: any[]): TenorGif[] {
  return (results || [])
    .map((r) => {
      const m = r.media_formats || (r.media && r.media[0]); // v2 vs v1
      const gif = m?.gif?.url || m?.mediumgif?.url;
      const preview =
        m?.tinygif?.url || m?.nanogif?.url || m?.gif?.url || gif;
      if (!gif) return null;
      return {
        id: String(r.id),
        url: gif,
        preview,
        description: r.content_description || r.title || "GIF",
      } as TenorGif;
    })
    .filter(Boolean) as TenorGif[];
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Tenor GIF search. Returns trending GIFs when the query is empty, otherwise
 * search results. Requests are debounced and the latest one wins. No key →
 * `missingKey` is true and no requests are made.
 */
export function useTenor(query: string) {
  const [gifs, setGifs] = useState<TenorGif[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  useEffect(() => {
    if (!TENOR_KEY) return;

    const id = ++reqId.current;
    setLoading(true);
    setError(null);

    const trimmed = query.trim();
    const endpoint = trimmed
      ? `${BASE}/search?key=${TENOR_KEY}&q=${encodeURIComponent(
          trimmed,
        )}&limit=${LIMIT}&media_filter=gif,tinygif&contentfilter=medium`
      : `${BASE}/featured?key=${TENOR_KEY}&limit=${LIMIT}&media_filter=gif,tinygif&contentfilter=medium`;

    const handle = setTimeout(() => {
      fetch(endpoint)
        .then((r) => r.json())
        .then((data) => {
          if (id !== reqId.current) return; // a newer request superseded this
          setGifs(normalize(data.results));
        })
        .catch(() => {
          if (id !== reqId.current) return;
          setError("Failed to load GIFs");
          setGifs([]);
        })
        .finally(() => {
          if (id === reqId.current) setLoading(false);
        });
    }, 350);

    return () => clearTimeout(handle);
  }, [query]);

  return { gifs, loading, error, missingKey: !TENOR_KEY };
}
