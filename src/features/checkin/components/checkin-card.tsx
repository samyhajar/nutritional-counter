import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { DailyCheckin } from "@/lib/db/schema";
import { getI18n } from "@/lib/i18n/server";
import type { MessageKey, Translate } from "@/lib/i18n/t";

import { recoveryOk } from "../domain/recovery";
import { saveCheckinAction } from "../server/actions";
import { toCheckinLike } from "../server/queries";

interface CheckinCardProps {
  checkin: DailyCheckin | null;
  date: string;
  /** Where to return after saving. */
  back?: string;
  error?: boolean;
}

const SCALES: {
  name: "energy" | "soreness" | "sleepQuality";
  label: MessageKey;
  low: MessageKey;
  high: MessageKey;
}[] = [
  {
    name: "energy",
    label: "checkin.energy",
    low: "checkin.low",
    high: "checkin.high",
  },
  {
    name: "soreness",
    label: "checkin.soreness",
    low: "checkin.none",
    high: "checkin.severe",
  },
  {
    name: "sleepQuality",
    label: "checkin.sleepQuality",
    low: "checkin.poor",
    high: "checkin.great",
  },
];

/** Today's check-in: a compact summary once saved, otherwise three 1-5 scales and hours slept. Plain form, no client JS. */
export async function CheckinCard({
  checkin,
  date,
  back = "/today",
  error,
}: CheckinCardProps) {
  const { t } = await getI18n();
  const like = checkin ? toCheckinLike(checkin) : null;
  const done = Boolean(checkin);
  const form = <CheckinForm t={t} checkin={checkin} date={date} back={back} />;

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <CardTitle>{t("checkin.title")}</CardTitle>
        {done ? (
          <CardHint className={recoveryOk(like) ? "text-accent" : "text-warn"}>
            {recoveryOk(like)
              ? t("checkin.recoveryOk")
              : t("checkin.recoveryLow")}
          </CardHint>
        ) : null}
      </div>
      {done && like ? (
        <CardHint className="mt-1 tabular">
          {t("checkin.done", {
            energy: like.energy,
            soreness: like.soreness,
            sleep: like.sleepQuality,
            hours:
              like.sleepHours === null
                ? ""
                : t("checkin.doneHours", { hours: like.sleepHours }),
          })}
        </CardHint>
      ) : (
        <CardHint className="mt-1">{t("checkin.hint")}</CardHint>
      )}
      {error ? (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {t("checkin.invalid")}
        </p>
      ) : null}
      {done ? (
        <details className="mt-2" open={error}>
          <summary className="cursor-pointer text-[13px] text-accent">
            {t("checkin.edit")}
          </summary>
          {form}
        </details>
      ) : (
        <div className="mt-2">{form}</div>
      )}
    </Card>
  );
}

function CheckinForm({
  t,
  checkin,
  date,
  back,
}: {
  t: Translate;
  checkin: DailyCheckin | null;
  date: string;
  back: string;
}) {
  return (
    <form action={saveCheckinAction} className="mt-2 flex flex-col gap-3">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="back" value={back} />
      {SCALES.map((scale) => (
        <fieldset key={scale.name}>
          <legend className="flex w-full justify-between text-[13px] font-medium text-fg-muted">
            <span>{t(scale.label)}</span>
            <span className="font-normal">
              {t(scale.low)} → {t(scale.high)}
            </span>
          </legend>
          <div className="mt-1.5 grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer">
                <input
                  type="radio"
                  name={scale.name}
                  value={n}
                  defaultChecked={
                    checkin ? checkin[scale.name] === n : undefined
                  }
                  required
                  className="peer sr-only"
                  aria-label={t("checkin.scaleLabel", {
                    label: t(scale.label),
                    n,
                  })}
                />
                <span className="flex min-h-10 items-center justify-center rounded-control border border-border bg-surface-raised text-[15px] font-medium tabular peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                  {n}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className="flex items-center justify-between gap-3 text-[13px] font-medium text-fg-muted">
        {t("checkin.sleepHours")}
        <input
          type="number"
          name="sleepHours"
          step="0.5"
          min={0}
          max={24}
          inputMode="decimal"
          defaultValue={checkin?.sleepHours ?? ""}
          className="min-h-10 w-24 rounded-control border border-border bg-surface-raised px-3 text-center text-base text-fg tabular"
        />
      </label>
      <Button type="submit" variant="secondary" full>
        {t("checkin.save")}
      </Button>
    </form>
  );
}
