"use client";

import { AlertTriangle, Check, ChevronDown, Minus, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardHint } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils/cn";

import { renderReason, renderSummary } from "../domain/progression";
import type { SessionDetail, SessionExerciseDetail } from "../server/queries";
import { deleteSetAction, saveSetAction, updateSessionExerciseAction, abandonWorkoutAction, finishWorkoutAction } from "../server/actions";
import { ExerciseImage } from "./exercise-image";
import { RestTimer, unlockAudio, type RestTimerHandle } from "./rest-timer";

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface SetRow {
  setIndex: number;
  setType: "warmup" | "working";
  weight: string;
  value: string; // reps or seconds
  rir: string;
  completed: boolean;
  status: SaveStatus;
  clientId: string;
  persisted: boolean;
}

interface ExerciseOption {
  id: string;
  slug: string;
  name: string;
}

interface Props {
  session: SessionDetail;
  exerciseOptions: ExerciseOption[];
}

function uuid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function buildRows(ex: SessionExerciseDetail): SetRow[] {
  const timed = ex.timeMaxSeconds !== null && ex.timeMaxSeconds > 0;
  const maxIndex = Math.max(ex.targetSets, ...ex.sets.map((s) => s.setIndex), 0);
  const priorWorking = ex.last?.sets.filter((s) => s.setType === "working") ?? [];
  const rows: SetRow[] = [];
  for (let i = 1; i <= maxIndex; i += 1) {
    const saved = ex.sets.find((s) => s.setIndex === i);
    if (saved) {
      rows.push({
        setIndex: i,
        setType: saved.setType,
        weight: saved.weightKg === null ? "" : String(Number(saved.weightKg)),
        value: timed ? (saved.durationSeconds === null ? "" : String(saved.durationSeconds)) : saved.reps === null ? "" : String(saved.reps),
        rir: saved.rir === null ? "" : String(Number(saved.rir)),
        completed: saved.completed,
        status: "saved",
        clientId: saved.clientId,
        persisted: true,
      });
      continue;
    }
    const prior = priorWorking[i - 1] ?? priorWorking[priorWorking.length - 1];
    const suggestedWeight = ex.suggestion.weightKg ?? prior?.weightKg ?? null;
    const suggestedValue = ex.suggestion.kind === "increase" ? ex.suggestion.target : timed ? (prior?.durationSeconds ?? ex.suggestion.target) : (prior?.reps ?? ex.suggestion.target);
    rows.push({
      setIndex: i,
      setType: "working",
      weight: timed ? "" : suggestedWeight === null ? "" : String(suggestedWeight),
      value: suggestedValue ? String(suggestedValue) : "",
      rir: "",
      completed: false,
      status: "idle",
      clientId: uuid(),
      persisted: false,
    });
  }
  return rows;
}

export function WorkoutSessionView({ session, exerciseOptions }: Props) {
  const { t } = useI18n();
  const finished = session.status !== "active";
  const timerRef = useRef<RestTimerHandle | null>(null);
  const registerTimer = useCallback((h: RestTimerHandle) => {
    timerRef.current = h;
  }, []);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (finished) return;
    const started = new Date(session.startedAt).getTime();
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [finished, session.startedAt]);

  useEffect(() => {
    if (finished || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {
        lock = null;
      }
    };
    void request();
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [finished]);

  const [progress, setProgress] = useState<Record<string, { done: number; target: number }>>({});
  const totals = Object.values(progress).reduce((acc, p) => ({ done: acc.done + p.done, target: acc.target + p.target }), { done: 0, target: 0 });

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-[calc(env(safe-area-inset-top)+3.9rem)] z-20 -mx-4 bg-bg/95 px-4 py-2 backdrop-blur">
        <div className="flex items-center justify-between text-[13px] text-fg-muted tabular">
          <span>{finished ? t("session.finished", { date: session.localDate }) : t("session.elapsed", { time: `${Math.floor(elapsed / 60)}:${(elapsed % 60).toString().padStart(2, "0")}` })}</span>
          <span>{t("session.workingSets", { done: totals.done, target: totals.target })}</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ring-track">
          <div className="h-full bg-accent transition-[width]" style={{ width: `${totals.target ? Math.round((totals.done / totals.target) * 100) : 0}%` }} />
        </div>
      </div>

      {session.introPhase ? <p className="rounded-control bg-accent-soft px-3 py-2 text-[13px]">{t("session.intro")}</p> : null}

      {session.exercises.map((ex) => (
        <ExerciseCard
          key={ex.id}
          ex={ex}
          finished={finished}
          exerciseOptions={exerciseOptions}
          onRest={(seconds) => timerRef.current?.start(seconds)}
          onProgress={(done, target) => setProgress((p) => (p[ex.id]?.done === done && p[ex.id]?.target === target ? p : { ...p, [ex.id]: { done, target } }))}
        />
      ))}

      {!finished ? (
        <Card>
          <form action={finishWorkoutAction} className="flex flex-col gap-3">
            <input type="hidden" name="sessionId" value={session.id} />
            <label htmlFor="notes" className="text-[13px] font-medium text-fg-muted">
              {t("session.notesOptional")}
            </label>
            <textarea id="notes" name="notes" rows={2} className="rounded-control border border-border bg-surface-raised px-3 py-2 text-base" placeholder={t("session.notesPlaceholder")} />
            <Button type="submit" size="lg" full>
              {t("session.finish")}
            </Button>
          </form>
          <form
            action={abandonWorkoutAction}
            className="mt-2"
            onSubmit={(e) => {
              if (!confirm(t("session.discardConfirm"))) e.preventDefault();
            }}
          >
            <input type="hidden" name="sessionId" value={session.id} />
            <Button type="submit" variant="ghost" full className="text-danger">
              {t("session.discard")}
            </Button>
          </form>
        </Card>
      ) : (
        <Card>
          <CardHint>
            {session.notes ? t("session.notes", { notes: session.notes }) : t("session.editsSaved")}{" "}
            <Link href="/train/history" className="text-accent underline">
              {t("session.history")}
            </Link>
          </CardHint>
        </Card>
      )}

      {!finished ? <RestTimer register={registerTimer} /> : null}
    </div>
  );
}

interface ExerciseCardProps {
  ex: SessionExerciseDetail;
  finished: boolean;
  exerciseOptions: ExerciseOption[];
  onRest: (seconds: number) => void;
  onProgress: (done: number, target: number) => void;
}

function ExerciseCard({ ex, finished, exerciseOptions, onRest, onProgress }: ExerciseCardProps) {
  const { t } = useI18n();
  const timed = ex.timeMaxSeconds !== null && ex.timeMaxSeconds > 0;
  const [rows, setRows] = useState<SetRow[]>(() => buildRows(ex));
  const [showGuide, setShowGuide] = useState(false);
  const [skipped, setSkipped] = useState(ex.skipped);
  const [pain, setPain] = useState(ex.painFlag);
  const [note, setNote] = useState(ex.notes ?? "");
  const [substituting, setSubstituting] = useState(false);

  const doneWorking = rows.filter((r) => r.setType === "working" && r.completed).length;
  const targetWorking = skipped ? 0 : Math.max(ex.targetSets, rows.filter((r) => r.setType === "working").length);
  useEffect(() => onProgress(doneWorking, targetWorking), [doneWorking, targetWorking, onProgress]);

  const update = (i: number, patch: Partial<SetRow>) => setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  async function persist(i: number, completed: boolean) {
    const row = rows[i]!;
    update(i, { status: "saving", completed });
    const result = await saveSetAction({
      sessionExerciseId: ex.id,
      setIndex: row.setIndex,
      setType: row.setType,
      weightKg: row.weight === "" ? null : Number(row.weight),
      reps: timed ? null : row.value === "" ? null : Number(row.value),
      durationSeconds: timed ? (row.value === "" ? null : Number(row.value)) : null,
      rir: row.rir === "" ? null : Number(row.rir),
      completed,
      clientId: row.clientId,
    });
    update(i, { status: result.ok ? "saved" : "error", persisted: result.ok ? true : row.persisted, completed: result.ok ? completed : row.completed });
    return result.ok;
  }

  async function toggleComplete(i: number) {
    unlockAudio();
    const row = rows[i]!;
    const next = !row.completed;
    const ok = await persist(i, next);
    if (ok && next && !finished && row.setType === "working") onRest(ex.restSeconds);
  }

  async function removeLast() {
    const last = rows[rows.length - 1];
    if (!last) return;
    if (last.persisted) {
      const result = await deleteSetAction({ sessionExerciseId: ex.id, setIndex: last.setIndex });
      if (!result.ok) return;
    }
    setRows((rs) => rs.slice(0, -1));
  }

  function addRow() {
    setRows((rs) => {
      const prev = rs[rs.length - 1];
      return [
        ...rs,
        {
          setIndex: (prev?.setIndex ?? 0) + 1,
          setType: "working",
          weight: prev?.weight ?? "",
          value: prev?.value ?? "",
          rir: "",
          completed: false,
          status: "idle",
          clientId: uuid(),
          persisted: false,
        },
      ];
    });
  }

  async function patchExercise(patch: { skipped?: boolean; painFlag?: boolean; notes?: string; substituteExerciseId?: string }) {
    await updateSessionExerciseAction({ sessionExerciseId: ex.id, ...patch });
  }

  const suggestionTone = ex.suggestion.kind === "increase" ? "text-accent" : ex.suggestion.kind === "reduce" ? "text-warn" : "text-fg-muted";
  const target = timed
    ? t("session.targetTime", { sets: ex.targetSets, min: ex.timeMinSeconds ?? 0, max: ex.timeMaxSeconds ?? 0, rest: ex.restSeconds })
    : t("session.targetReps", { sets: ex.targetSets, min: ex.repMin, max: ex.repMax, rest: ex.restSeconds });

  return (
    <Card className={cn(skipped && "opacity-60")}>
      <div className="flex gap-3">
        <ExerciseImage images={ex.exercise.images} alt={ex.exercise.name} className="h-24 w-28 shrink-0" animate={!finished} />
        <div className="min-w-0 flex-1">
          <Link href={`/train/exercise/${ex.exercise.slug}`} className="block text-[16px] font-semibold leading-tight">
            {ex.exercise.name}
          </Link>
          {ex.exercise.name !== ex.exercise.nameEn ? <p className="text-[12px] text-fg-muted">{ex.exercise.nameEn}</p> : ex.exercise.nameDe ? <p className="text-[12px] text-fg-muted">{ex.exercise.nameDe}</p> : null}
          {ex.substitutedFor ? <p className="text-[12px] text-warn">{t("session.substituteFor", { name: ex.substitutedFor.name })}</p> : null}
          <p className="mt-1 text-[13px] tabular">{target}</p>
          <p className={cn("mt-1 text-[13px]", suggestionTone)}>
            <span className="font-medium">{renderSummary(t, ex.suggestion.summary)}</span>
          </p>
        </div>
      </div>

      <p className="mt-2 text-[13px] text-fg-muted">
        <span className="font-medium text-fg">{t("session.suggestion")}</span> {renderReason(t, ex.suggestion.reason)}
      </p>

      <button type="button" className="mt-2 flex min-h-9 items-center gap-1 text-[13px] text-accent" onClick={() => setShowGuide((s) => !s)} aria-expanded={showGuide}>
        <ChevronDown className={cn("size-4 transition-transform", showGuide && "rotate-180")} aria-hidden /> {t("session.cues")}
      </button>
      {showGuide ? (
        <ul className="mb-2 list-disc space-y-1 ps-5 text-[13px] text-fg-muted">
          {ex.exercise.cues.map((c) => (
            <li key={c}>{c}</li>
          ))}
          {ex.exercise.mistakes.length ? <li className="text-warn">{t("session.avoid", { text: ex.exercise.mistakes.join(" ") })}</li> : null}
        </ul>
      ) : null}

      {!skipped ? (
        <div className="mt-2 overflow-hidden rounded-control border border-border">
          <div className="grid grid-cols-[2.25rem_1fr_1fr_3.25rem_3rem] items-center gap-1 bg-surface-raised px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-fg-muted">
            <span>{t("session.set")}</span>
            <span>{timed ? "—" : t("unit.kg")}</span>
            <span>{timed ? t("session.sec") : t("unit.reps")}</span>
            <span>RIR</span>
            <span className="sr-only">{t("session.done")}</span>
          </div>
          {rows.map((row, i) => (
            <div key={row.clientId} className={cn("grid grid-cols-[2.25rem_1fr_1fr_3.25rem_3rem] items-center gap-1 border-t border-border px-2 py-1.5", row.completed && "bg-accent-soft/50")}>
              <button
                type="button"
                className={cn("min-h-9 rounded-md text-[12px] font-semibold tabular", row.setType === "warmup" ? "bg-warn/20 text-warn" : "text-fg-muted")}
                title={t("session.toggleWarmup")}
                onClick={() => {
                  const setType = row.setType === "warmup" ? "working" : "warmup";
                  update(i, { setType });
                  if (row.persisted) void persist(i, row.completed);
                }}
              >
                {row.setType === "warmup" ? "W" : row.setIndex}
              </button>
              {timed ? (
                <span className="text-center text-[13px] text-fg-muted">—</span>
              ) : (
                <NumberInput value={row.weight} step={0.5} ariaLabel={t("session.setWeight", { n: row.setIndex })} onChange={(v) => update(i, { weight: v, status: row.persisted ? "idle" : row.status })} onBlur={() => row.persisted && persist(i, row.completed)} />
              )}
              <NumberInput value={row.value} step={1} ariaLabel={timed ? t("session.setSeconds", { n: row.setIndex }) : t("session.setReps", { n: row.setIndex })} onChange={(v) => update(i, { value: v, status: row.persisted ? "idle" : row.status })} onBlur={() => row.persisted && persist(i, row.completed)} />
              <NumberInput value={row.rir} step={1} ariaLabel={t("session.setRir", { n: row.setIndex })} placeholder="–" onChange={(v) => update(i, { rir: v })} onBlur={() => row.persisted && persist(i, row.completed)} />
              <button
                type="button"
                aria-label={row.completed ? t("session.markIncomplete", { n: row.setIndex }) : t("session.completeSet", { n: row.setIndex })}
                className={cn(
                  "flex min-h-11 items-center justify-center rounded-control border transition-colors",
                  row.completed ? "border-accent bg-accent text-accent-fg" : "border-border text-fg-muted",
                  row.status === "error" && "border-danger text-danger",
                )}
                disabled={row.status === "saving"}
                onClick={() => toggleComplete(i)}
              >
                {row.status === "saving" ? <RefreshCw className="size-4 animate-spin" aria-hidden /> : row.status === "error" ? <AlertTriangle className="size-4" aria-hidden /> : <Check className="size-5" aria-hidden />}
              </button>
              {row.status === "error" ? <p className="col-span-5 text-[12px] text-danger">{t("session.notSaved")}</p> : null}
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-border px-2 py-1">
            <button type="button" className="flex min-h-9 items-center gap-1 px-1 text-[13px] text-fg-muted" onClick={removeLast} disabled={rows.length <= 1}>
              <Minus className="size-4" aria-hidden /> {t("session.removeSet")}
            </button>
            <button type="button" className="flex min-h-9 items-center gap-1 px-1 text-[13px] text-accent" onClick={addRow}>
              <Plus className="size-4" aria-hidden /> {t("session.addSet")}
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-[13px] text-fg-muted">{t("session.skippedThis")}</p>
      )}

      <div className="mt-2 flex flex-wrap gap-2 text-[13px]">
        <button
          type="button"
          className={cn("min-h-9 rounded-full border px-3", skipped ? "border-accent text-accent" : "border-border text-fg-muted")}
          onClick={() => {
            const v = !skipped;
            setSkipped(v);
            void patchExercise({ skipped: v });
          }}
        >
          {skipped ? t("session.unskip") : t("session.skip")}
        </button>
        <button
          type="button"
          className={cn("min-h-9 rounded-full border px-3", pain ? "border-danger text-danger" : "border-border text-fg-muted")}
          onClick={() => {
            const v = !pain;
            setPain(v);
            void patchExercise({ painFlag: v });
          }}
        >
          {pain ? t("session.painFlagged") : t("session.flagPain")}
        </button>
        <button type="button" className="min-h-9 rounded-full border border-border px-3 text-fg-muted" onClick={() => setSubstituting((s) => !s)}>
          {t("session.substitute")}
        </button>
      </div>
      {substituting ? (
        <select
          aria-label={t("session.substituteLabel")}
          className="mt-2 min-h-11 w-full rounded-control border border-border bg-surface-raised px-3 text-base"
          defaultValue=""
          onChange={async (e) => {
            if (!e.target.value) return;
            await patchExercise({ substituteExerciseId: e.target.value });
            window.location.reload();
          }}
        >
          <option value="">{t("session.chooseReplacement")}</option>
          {[...ex.exercise.substitutions.map((slug) => exerciseOptions.find((o) => o.slug === slug)).filter((o): o is ExerciseOption => Boolean(o)), ...exerciseOptions.filter((o) => !ex.exercise.substitutions.includes(o.slug) && o.id !== ex.exercise.id)].map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      ) : null}
      <input
        aria-label={t("session.notesFor", { name: ex.exercise.name })}
        className="mt-2 min-h-9 w-full rounded-control border border-border bg-surface-raised px-3 text-[14px]"
        placeholder={t("session.notePlaceholder")}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => patchExercise({ notes: note || "" })}
      />
    </Card>
  );
}

function NumberInput({ value, step, ariaLabel, placeholder, onChange, onBlur }: { value: string; step: number; ariaLabel: string; placeholder?: string; onChange: (v: string) => void; onBlur?: () => void }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      step={step}
      min={0}
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      className="min-h-11 w-full rounded-md border border-border bg-surface px-2 text-center text-base tabular"
    />
  );
}
