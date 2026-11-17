CREATE TABLE "daily_checkin" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"local_date" date NOT NULL,
	"energy" integer NOT NULL,
	"soreness" integer NOT NULL,
	"sleep_quality" integer NOT NULL,
	"sleep_hours" numeric(4, 1),
	"mood" integer,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daily_checkin_scales" CHECK ("daily_checkin"."energy" BETWEEN 1 AND 5 AND "daily_checkin"."soreness" BETWEEN 1 AND 5 AND "daily_checkin"."sleep_quality" BETWEEN 1 AND 5 AND ("daily_checkin"."mood" IS NULL OR "daily_checkin"."mood" BETWEEN 1 AND 5)),
	CONSTRAINT "daily_checkin_sleep_range" CHECK ("daily_checkin"."sleep_hours" IS NULL OR ("daily_checkin"."sleep_hours" BETWEEN 0 AND 24))
);
--> statement-breakpoint
ALTER TABLE "daily_checkin" ADD CONSTRAINT "daily_checkin_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "daily_checkin_user_date_uq" ON "daily_checkin" USING btree ("user_id","local_date");