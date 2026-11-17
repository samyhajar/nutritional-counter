"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils/cn";

interface ExerciseImageProps {
  images: string[];
  alt: string;
  className?: string;
  /** Alternate between the two frames automatically (respects reduced motion). */
  animate?: boolean;
  sizes?: string;
}

/** Shows the two demonstration frames of an exercise; tap to flip, or auto-alternate. */
export function ExerciseImage({ images, alt, className, animate = false, sizes = "(max-width: 640px) 100vw, 320px" }: ExerciseImageProps) {
  const [frame, setFrame] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!animate || manual || images.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setFrame((f) => (f + 1) % images.length), 1400);
    return () => window.clearInterval(id);
  }, [animate, manual, images.length]);

  if (images.length === 0) {
    return <div className={cn("flex items-center justify-center rounded-control bg-surface-raised text-[13px] text-fg-muted", className)}>No image</div>;
  }
  const src = images[frame] ?? images[0]!;
  // Decorative use (empty alt, e.g. thumbnails inside a link): a plain image, no interactive frame switcher.
  if (alt === "") {
    return (
      <div aria-hidden className={cn("relative overflow-hidden rounded-control bg-white", className)}>
        <Image src={src} alt="" fill sizes={sizes} className="object-contain" unoptimized />
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={`${alt}: frame ${frame + 1} of ${images.length}. Tap to switch.`}
      className={cn("relative overflow-hidden rounded-control bg-white", className)}
      onClick={() => {
        setManual(true);
        setFrame((f) => (f + 1) % images.length);
      }}
    >
      <Image src={src} alt={alt} fill sizes={sizes} className="object-contain" unoptimized />
      {images.length > 1 ? (
        <span className="absolute bottom-1 right-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white tabular">
          {frame + 1}/{images.length}
        </span>
      ) : null}
    </button>
  );
}
