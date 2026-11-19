import { Button } from "@/components/ui/button";
import { Card, CardHint, CardText, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import type { Translate } from "@/lib/i18n/t";

import type { ReminderPrefs } from "../domain/reminders";
import { saveReminderPrefsAction } from "../server/actions";
import { PushToggle } from "./push-toggle";

interface RemindersCardProps {
  prefs: ReminderPrefs;
  devices: number;
  publicKey: string | null;
  t: Translate;
  saved?: boolean;
  error?: boolean;
}

const BEFORE_OPTIONS = [0, 15, 30, 60, 120] as const;
const CAP_OPTIONS = [2, 3, 4, 6, 8] as const;

/** Settings › Reminders: this device's switch, then the times, all in the user's local time. */
export function RemindersCard({ prefs, devices, publicKey, t, saved, error }: RemindersCardProps) {
  return (
    <Card id="reminders" className="scroll-mt-24">
      <CardTitle>{t("reminders.title")}</CardTitle>
      <CardText className="mt-1">{t("reminders.hint")}</CardText>

      <div className="mt-4 rounded-panel border border-border bg-surface-raised p-3">
        <p className="t-label">{t("reminders.device")}</p>
        <div className="mt-2">
          <PushToggle publicKey={publicKey} />
        </div>
        {devices > 1 ? <CardHint className="mt-2">{t("reminders.devices", { n: devices })}</CardHint> : null}
      </div>

      <form action={saveReminderPrefsAction} className="mt-4 flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="text-[14px] font-medium">{t("reminders.meals")}</legend>
          <MealRow name="breakfast" label={t("slot.breakfast")} time={prefs.breakfastTime} />
          <MealRow name="lunch" label={t("slot.lunch")} time={prefs.lunchTime} />
          <MealRow name="dinner" label={t("slot.dinner")} time={prefs.dinnerTime} />
        </fieldset>

        <div className="flex flex-col gap-2">
          <label className="flex min-h-11 items-center gap-3 text-[16px]">
            <input type="checkbox" name="workoutReminder" defaultChecked={prefs.workoutReminder} className="size-5 accent-[var(--accent)]" />
            {t("reminders.workout")}
          </label>
          <Select name="workoutMinutesBefore" defaultValue={String(prefs.workoutMinutesBefore)} aria-label={t("reminders.workoutWhen")}>
            {BEFORE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n === 0 ? t("reminders.atPlannedTime") : t("reminders.minutesBefore", { n })}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex min-h-11 flex-1 items-center gap-3 text-[16px]">
            <input type="checkbox" name="eveningCheck" defaultChecked={prefs.eveningCheck} className="size-5 accent-[var(--accent)]" />
            {t("reminders.evening")}
          </label>
          <Input type="time" name="eveningTime" defaultValue={prefs.eveningTime ?? "20:30"} aria-label={t("reminders.evening")} className="w-28 shrink-0" />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-[14px] font-medium">{t("reminders.quiet")}</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-2 text-[14px] text-fg-muted">
              {t("reminders.quietFrom")}
              <Input type="time" name="quietFrom" defaultValue={prefs.quietFrom ?? ""} />
            </label>
            <label className="flex flex-col gap-2 text-[14px] text-fg-muted">
              {t("reminders.quietTo")}
              <Input type="time" name="quietTo" defaultValue={prefs.quietTo ?? ""} />
            </label>
          </div>
        </fieldset>

        <label className="flex items-center justify-between gap-3 text-[16px]">
          {t("reminders.maxPerDay")}
          <Select name="maxPerDay" defaultValue={String(prefs.maxPerDay)} className="w-24 shrink-0">
            {CAP_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </label>

        {error ? (
          <p role="alert" className="field-error">
            {t("reminders.invalid")}
          </p>
        ) : saved ? (
          <p role="status" className="text-[14px] font-medium">
            {t("reminders.saved")}
          </p>
        ) : null}
        <Button type="submit" variant="secondary" full>
          {t("reminders.save")}
        </Button>
      </form>
    </Card>
  );
}

function MealRow({ name, label, time }: { name: "breakfast" | "lunch" | "dinner"; label: string; time: string | null }) {
  return (
    <div className="flex items-center gap-3">
      <label className="flex min-h-11 flex-1 items-center gap-3 text-[16px]">
        <input type="checkbox" name={`${name}On`} defaultChecked={time !== null} className="size-5 accent-[var(--accent)]" />
        {label}
      </label>
      <Input type="time" name={`${name}Time`} defaultValue={time ?? ""} aria-label={label} className="w-28 shrink-0" />
    </div>
  );
}
