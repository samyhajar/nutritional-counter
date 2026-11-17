ALTER TABLE "exercise" ADD COLUMN "i18n" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "exercise" ADD COLUMN "is_timed" boolean DEFAULT false NOT NULL;