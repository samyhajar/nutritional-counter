"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { useI18n } from "@/lib/i18n/client";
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
  const { t } = useI18n();
  const [frame, setFrame] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!animate || manual || images.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setFrame((f) => (f + 1) % images.length), 1400);
    return () => window.clearInterval(id);
  }, [animate, manual, images.length]);

  if (images.length === 0) {
    return <div className={cn("flex items-center justify-center rounded-panel border border-border bg-surface text-[13px] text-fg-muted", className)}>{t("exercise.noImage")}</div>;
  }
  const src = images[frame] ?? images[0]!;
  // Decorative use (empty alt, e.g. thumbnails inside a link): a plain image, no interactive frame switcher.
  if (alt === "") {
    return (
      <div aria-hidden className={cn("relative overflow-hidden rounded-panel bg-white", className)}>
        <Image src={src} alt="" fill sizes={sizes} className="object-contain" unoptimized />
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={t("exercise.frameLabel", { name: alt, n: frame + 1, total: images.length })}
      className={cn("relative overflow-hidden rounded-panel bg-white", className)}
      onClick={() => {
        setManual(true);
        setFrame((f) => (f + 1) % images.length);
      }}
    >
      <Image src={src} alt={alt} fill sizes={sizes} className="object-contain" unoptimized />
      {images.length > 1 ? (
        <span className="absolute bottom-2 inset-e-2 rounded-full bg-[#111111] px-2 py-0.5 text-[13px] font-medium text-white tabular">
          {frame + 1}/{images.length}
        </span>
      ) : null}
    </button>
  );
}
