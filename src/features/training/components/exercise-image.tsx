"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils/cn";

interface ExerciseImageProps {
  images: string[];
  alt: string;
  className?: string;
  /** Alternate between the two frames automatically (respects reduced motion). */
  animate?: boolean;
  sizes?: string;
  /** Shown under the looping frames in the viewer. */
  instructions?: string[];
}

function useFrameLoop(count: number, running: boolean, intervalMs: number): number {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!running || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setFrame((f) => (f + 1) % count), intervalMs);
    return () => window.clearInterval(id);
  }, [running, count, intervalMs]);
  return frame;
}

/**
 * The two demonstration frames of an exercise. Decorative use (empty alt) is a
 * plain picture; otherwise a tap opens the viewer, where the frames loop like
 * a short clip with the instructions underneath.
 */
export function ExerciseImage({ images, alt, className, animate = false, sizes = "(max-width: 640px) 100vw, 320px", instructions = [] }: ExerciseImageProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frame = useFrameLoop(images.length, animate && !open, 1400);
  const clipFrame = useFrameLoop(images.length, open, 700);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (images.length === 0) {
    return <div className={cn("flex items-center justify-center rounded-panel border border-border bg-surface text-[13px] text-fg-muted", className)}>{t("exercise.noImage")}</div>;
  }
  const src = images[frame] ?? images[0]!;
  // Decorative use (empty alt, e.g. thumbnails inside a link): a plain image, no viewer.
  if (alt === "") {
    return (
      <div aria-hidden className={cn("relative overflow-hidden rounded-panel bg-white", className)}>
        <Image src={src} alt="" fill sizes={sizes} className="object-contain" unoptimized />
      </div>
    );
  }
  return (
    <>
      <button type="button" aria-label={t("exercise.watch", { name: alt })} className={cn("group relative overflow-hidden rounded-panel bg-white", className)} onClick={() => setOpen(true)}>
        <Image src={src} alt={alt} fill sizes={sizes} className="object-contain" unoptimized />
        <span className="absolute bottom-2 inset-e-2 rounded-full bg-[#111111] px-2.5 py-1 text-[13px] font-medium text-white">{t("exercise.watchShort")}</span>
      </button>
      <dialog
        ref={dialogRef}
        className="m-auto w-[min(100vw-2rem,32rem)] rounded-card border border-border bg-surface p-0 text-fg backdrop:bg-[#111111]/60"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        {open ? (
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-[20px] leading-tight">{alt}</h2>
              <button
                type="button"
                aria-label={t("common.close")}
                className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-full text-fg-muted hover:text-fg"
                onClick={() => setOpen(false)}
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-panel bg-white">
              <Image src={images[clipFrame] ?? images[0]!} alt="" fill sizes="(max-width: 640px) 100vw, 512px" className="object-contain" unoptimized />
            </div>
            <p className="text-[13px] text-fg-muted">{t("exercise.clipHint")}</p>
            {instructions.length ? (
              <ol className="list-decimal space-y-1.5 ps-5 text-[16px]" lang="en" dir="ltr">
                {instructions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            ) : null}
            <button type="button" className="btn btn-secondary w-full" onClick={() => setOpen(false)}>
              {t("common.close")}
            </button>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
