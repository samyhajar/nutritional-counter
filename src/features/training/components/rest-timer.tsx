"use client";

import { Pause, Play, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n/client";

let audioContext: AudioContext | null = null;

/** Must be called from a user gesture once so iOS allows later playback. */
export function unlockAudio() {
  try {
    if (!audioContext) audioContext = new AudioContext();
    if (audioContext.state === "suspended") void audioContext.resume();
  } catch {
    audioContext = null;
  }
}

function chime() {
  if (!audioContext) return;
  try {
    const now = audioContext.currentTime;
    [0, 0.18, 0.36].forEach((offset, i) => {
      const osc = audioContext!.createOscillator();
      const gain = audioContext!.createGain();
      osc.type = "sine";
      osc.frequency.value = i === 2 ? 1046 : 784;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.3, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.16);
      osc.connect(gain).connect(audioContext!.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  } catch {
    /* audio is best-effort */
  }
}

export interface RestTimerHandle {
  start: (seconds: number) => void;
}

interface RestTimerProps {
  /** Receives the imperative start function once mounted. */
  register: (handle: RestTimerHandle) => void;
}

export function RestTimer({ register }: RestTimerProps) {
  const { t } = useI18n();
  const [total, setTotal] = useState(0);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [pausedRemaining, setPausedRemaining] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const chimed = useRef(false);

  const start = useCallback((seconds: number) => {
    chimed.current = false;
    setTotal(seconds);
    setPausedRemaining(null);
    setEndsAt(Date.now() + seconds * 1000);
  }, []);

  useEffect(() => {
    register({ start });
  }, [register, start]);

  useEffect(() => {
    if (endsAt === null || pausedRemaining !== null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [endsAt, pausedRemaining]);

  const remaining = pausedRemaining ?? (endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000)));

  useEffect(() => {
    if (endsAt !== null && pausedRemaining === null && remaining === 0 && !chimed.current) {
      chimed.current = true;
      chime();
    }
  }, [remaining, endsAt, pausedRemaining]);

  if (endsAt === null) return null;
  const done = remaining === 0;
  const progress = total > 0 ? 1 - remaining / total : 1;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom))] z-30 mx-auto max-w-lg px-3 pb-2"
    >
      <div className="rounded-card border border-border bg-surface shadow-lg">
        <div className="h-1 overflow-hidden rounded-t-card bg-ring-track">
          <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <div className="flex items-center gap-3 px-4 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium uppercase tracking-wide text-fg-muted">{done ? t("timer.restDone") : t("timer.rest")}</p>
            <p className="text-2xl font-semibold tabular">{formatSeconds(remaining)}</p>
          </div>
          <button
            type="button"
            className="min-h-11 rounded-control border border-border px-3 text-[13px] font-semibold"
            onClick={() => {
              if (pausedRemaining !== null) {
                setEndsAt(Date.now() + pausedRemaining * 1000);
                setPausedRemaining(null);
              } else {
                setEndsAt((e) => (e !== null ? e + 30_000 : e));
                setTotal((tt) => tt + 30);
              }
            }}
          >
            {pausedRemaining !== null ? t("timer.resume") : t("timer.plus30")}
          </button>
          {pausedRemaining === null && !done ? (
            <button type="button" aria-label={t("timer.pause")} className="flex size-11 items-center justify-center rounded-full text-fg-muted" onClick={() => setPausedRemaining(remaining)}>
              <Pause className="size-5" aria-hidden />
            </button>
          ) : pausedRemaining !== null ? (
            <button
              type="button"
              aria-label={t("timer.resumeLabel")}
              className="flex size-11 items-center justify-center rounded-full text-fg-muted"
              onClick={() => {
                setEndsAt(Date.now() + pausedRemaining * 1000);
                setPausedRemaining(null);
              }}
            >
              <Play className="size-5" aria-hidden />
            </button>
          ) : null}
          <button type="button" aria-label={t("timer.dismiss")} className="flex size-11 items-center justify-center rounded-full text-fg-muted" onClick={() => setEndsAt(null)}>
            <X className="size-5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}
