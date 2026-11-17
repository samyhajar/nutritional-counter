import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import type { ScheduleRule } from "@/lib/db/schema";

import { WEEKDAY_NAMES } from "../domain/schedule";
import { saveScheduleAction } from "../server/actions";

interface TemplateOption {
  id: string;
  name: string;
  code: string;
}

/** Server-rendered weekly planner: one select per weekday plus a preferred time. */
export function ScheduleForm({ templates, rules }: { templates: TemplateOption[]; rules: ScheduleRule[] }) {
  const time = rules.find((r) => r.preferredTime)?.preferredTime?.slice(0, 5) ?? "09:30";
  return (
    <form action={saveScheduleAction} className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border">
        {WEEKDAY_NAMES.map((name, i) => {
          const weekday = i + 1;
          const current = rules.find((r) => r.weekday === weekday)?.templateId ?? "";
          const id = `d${weekday}`;
          return (
            <li key={id} className="flex items-center gap-3 py-2">
              <label htmlFor={id} className="w-24 shrink-0 text-[14px]">
                {name}
              </label>
              <Select id={id} name={id} defaultValue={current} className="min-h-10 flex-1 text-[14px]">
                <option value="">Rest</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-3">
        <label htmlFor="schedule-time" className="w-24 shrink-0 text-[14px]">
          Usual time
        </label>
        <Input id="schedule-time" name="time" type="time" defaultValue={time} className="min-h-10 flex-1" />
      </div>
      <Button type="submit" variant="secondary" full>
        Save training week
      </Button>
    </form>
  );
}
