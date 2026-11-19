import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import type { ScheduleRule } from "@/lib/db/schema";
import type { Translate } from "@/lib/i18n/t";

import { saveScheduleAction } from "../server/actions";

interface TemplateOption {
  id: string;
  name: string;
  code: string;
}

const WEEKDAY_KEYS = ["weekday.1", "weekday.2", "weekday.3", "weekday.4", "weekday.5", "weekday.6", "weekday.7"] as const;

/** Server-rendered weekly planner: one select per weekday plus a preferred time. */
export function ScheduleForm({ templates, rules, t }: { templates: TemplateOption[]; rules: ScheduleRule[]; t: Translate }) {
  const time = rules.find((r) => r.preferredTime)?.preferredTime?.slice(0, 5) ?? "09:30";
  return (
    <form action={saveScheduleAction} className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-border">
        {WEEKDAY_KEYS.map((key, i) => {
          const weekday = i + 1;
          const current = rules.find((r) => r.weekday === weekday)?.templateId ?? "";
          const id = `d${weekday}`;
          return (
            <li key={id} className="flex items-center gap-3 py-2">
              <label htmlFor={id} className="w-24 shrink-0 text-[14px] font-medium">
                {t(key)}
              </label>
              <Select id={id} name={id} defaultValue={current} className="min-h-11 flex-1 text-[14px]">
                <option value="">{t("common.rest")}</option>
                {templates.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.name}
                  </option>
                ))}
              </Select>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-3">
        <label htmlFor="schedule-time" className="w-24 shrink-0 text-[14px] font-medium">
          {t("settings.usualTime")}
        </label>
        <Input id="schedule-time" name="time" type="time" defaultValue={time} className="min-h-11 flex-1" />
      </div>
      <Button type="submit" variant="secondary" full>
        {t("settings.saveWeek")}
      </Button>
    </form>
  );
}
