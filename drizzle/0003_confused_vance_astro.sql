CREATE TABLE "exercise_setting" (
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"increment_kg" numeric(5, 2),
	"rest_seconds" integer,
	"note" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercise_setting_user_id_exercise_id_pk" PRIMARY KEY("user_id","exercise_id")
);
--> statement-breakpoint
CREATE TABLE "food_item_stat" (
	"user_id" uuid NOT NULL,
	"food_item_id" uuid NOT NULL,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"use_count" integer DEFAULT 0 NOT NULL,
	"last_used_at" timestamp with time zone,
	CONSTRAINT "food_item_stat_user_id_food_item_id_pk" PRIMARY KEY("user_id","food_item_id")
);
--> statement-breakpoint
ALTER TABLE "workout_template" DROP CONSTRAINT "workout_template_code_unique";--> statement-breakpoint
DROP INDEX "food_item_recent_idx";--> statement-breakpoint
ALTER TABLE "workout_template" ADD COLUMN "user_id" uuid;--> statement-breakpoint
ALTER TABLE "food_item" ADD COLUMN "owner_id" uuid;--> statement-breakpoint
-- Backfill (hand-written): before this migration the app had a single account, which owns everything so far.
UPDATE "workout_template" SET "user_id" = (SELECT "id" FROM "user" ORDER BY "created_at" ASC LIMIT 1) WHERE "user_id" IS NULL;--> statement-breakpoint
DELETE FROM "workout_template" WHERE "user_id" IS NULL;--> statement-breakpoint
ALTER TABLE "workout_template" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
UPDATE "food_item" SET "owner_id" = (SELECT "id" FROM "user" ORDER BY "created_at" ASC LIMIT 1) WHERE "source" = 'custom' AND "source_id" IS DISTINCT FROM 'generic-whey' AND "owner_id" IS NULL;--> statement-breakpoint
INSERT INTO "food_item_stat" ("user_id", "food_item_id", "is_favorite", "use_count", "last_used_at")
SELECT u."id", f."id", f."is_favorite", f."use_count", f."last_used_at"
FROM "food_item" f CROSS JOIN (SELECT "id" FROM "user" ORDER BY "created_at" ASC LIMIT 1) u
WHERE f."is_favorite" OR f."use_count" > 0 OR f."last_used_at" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "exercise_setting" ADD CONSTRAINT "exercise_setting_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_setting" ADD CONSTRAINT "exercise_setting_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_item_stat" ADD CONSTRAINT "food_item_stat_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_item_stat" ADD CONSTRAINT "food_item_stat_food_item_id_food_item_id_fk" FOREIGN KEY ("food_item_id") REFERENCES "public"."food_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "food_item_stat_recent_idx" ON "food_item_stat" USING btree ("user_id","last_used_at");--> statement-breakpoint
ALTER TABLE "workout_template" ADD CONSTRAINT "workout_template_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_item" ADD CONSTRAINT "food_item_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "workout_template_user_code_uq" ON "workout_template" USING btree ("user_id","code");--> statement-breakpoint
CREATE INDEX "food_item_owner_idx" ON "food_item" USING btree ("owner_id");