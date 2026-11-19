import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  auth: false,
  functions: {
    // The reminder scheduler: a Function Trigger calls it every 15 minutes and it
    // relays the tick to the app (see neon/reminders/index.ts and docs/OPERATIONS.md).
    reminders: {
      name: "reminder cron relay",
      source: "neon/reminders/index.ts",
      env: {
        APP_URL: process.env.REMINDER_APP_URL ?? "https://nutritional-counter.vercel.app",
        CRON_SECRET: { value: process.env.CRON_SECRET, required: true },
      },
    },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
