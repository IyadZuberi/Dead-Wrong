"use client";
import { createContext, useContext } from "react";
import { Blob } from "./Blob";
import type { Hat } from "@/lib/types";

export const PhotosContext = createContext<Record<string, string>>({});

/** Player picture: an uploaded photo as a white-outlined sticker, else the jelly blob. */
export function Avatar({ id, color, hat, ghost = false, size = 64, src }: { id?: string; color: string; hat: Hat; ghost?: boolean; size?: number; src?: string }) {
  const photos = useContext(PhotosContext);
  const url = src ?? (id ? photos[id] : undefined);
  if (!url) return <Blob color={color} hat={hat} ghost={ghost} size={size} />;
  return (
    <span className="relative inline-block" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny data-URL sticker, not a hosted image */}
      <img src={url} alt="" width={size} height={size} className="size-full object-cover"
        style={{ borderRadius: "42% 58% 55% 45% / 50% 45% 55% 50%", border: `${Math.max(3, size / 16)}px solid var(--paper)`, boxShadow: "0 4px 0 var(--ink)", filter: ghost ? "grayscale(.7) brightness(1.15) drop-shadow(0 0 8px #8fa8ff)" : undefined, opacity: ghost ? 0.75 : 1, background: color }} />
      {ghost && <span className="absolute -right-1 -top-1" style={{ fontSize: size / 3 }} aria-hidden>👻</span>}
    </span>
  );
}
