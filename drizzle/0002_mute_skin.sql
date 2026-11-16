CREATE TABLE "food_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"food_item_id" uuid,
	"local_date" date NOT NULL,
	"consumed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"meal_slot" text DEFAULT 'snack' NOT NULL,
	"quantity" numeric(9, 3) NOT NULL,
	"unit" text NOT NULL,
	"serving_label" text,
	"grams_total" numeric(9, 2) NOT NULL,
	"kcal" numeric(9, 2),
	"protein_g" numeric(8, 2),
	"carbs_g" numeric(8, 2),
	"fat_g" numeric(8, 2),
	"fiber_g" numeric(8, 2),
	"sugar_g" numeric(8, 2),
	"sat_fat_g" numeric(8, 2),
	"salt_g" numeric(8, 2),
	"snapshot_name" text NOT NULL,
	"snapshot_source" text NOT NULL,
	"energy_origin" text DEFAULT 'label' NOT NULL,
	"group_id" uuid,
	"note" text,
	"client_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "food_entry_client_id_unique" UNIQUE("client_id"),
	CONSTRAINT "food_entry_quantity_positive" CHECK ("food_entry"."quantity" > 0),
	CONSTRAINT "food_entry_grams_positive" CHECK ("food_entry"."grams_total" > 0)
);
--> statement-breakpoint
CREATE TABLE "food_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"source_id" text,
	"name" text NOT NULL,
	"name_de" text,
	"synonyms" text,
	"brand" text,
	"barcode" text,
	"category" text,
	"basis" text DEFAULT 'per_100g' NOT NULL,
	"density" numeric(6, 3),
	"kcal" numeric(8, 2),
	"kj" numeric(8, 2),
	"protein_g" numeric(7, 3),
	"carbs_g" numeric(7, 3),
	"fat_g" numeric(7, 3),
	"fiber_g" numeric(7, 3),
	"sugar_g" numeric(7, 3),
	"sat_fat_g" numeric(7, 3),
	"salt_g" numeric(7, 3),
	"sodium_mg" numeric(9, 3),
	"energy_origin" text DEFAULT 'label' NOT NULL,
	"completeness" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"raw_payload" jsonb,
	"license" text,
	"attribution" text,
	"fetched_at" timestamp with time zone,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"use_count" integer DEFAULT 0 NOT NULL,
	"last_used_at" timestamp with time zone,
	"is_archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "food_item_nonnegative" CHECK (COALESCE("food_item"."kcal",0) >= 0 AND COALESCE("food_item"."protein_g",0) >= 0 AND COALESCE("food_item"."carbs_g",0) >= 0 AND COALESCE("food_item"."fat_g",0) >= 0)
);
--> statement-breakpoint
CREATE TABLE "food_serving" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"food_item_id" uuid NOT NULL,
	"label" text NOT NULL,
	"grams" numeric(8, 2) NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "food_serving_grams_positive" CHECK ("food_serving"."grams" > 0)
);
--> statement-breakpoint
CREATE TABLE "saved_meal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'meal' NOT NULL,
	"default_slot" text,
	"note" text,
	"use_count" integer DEFAULT 0 NOT NULL,
	"last_used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "saved_meal_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"saved_meal_id" uuid NOT NULL,
	"food_item_id" uuid NOT NULL,
	"quantity" numeric(9, 3) NOT NULL,
	"unit" text NOT NULL,
	"serving_label" text,
	"sort" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "saved_meal_item_quantity_positive" CHECK ("saved_meal_item"."quantity" > 0)
);
--> statement-breakpoint
ALTER TABLE "food_entry" ADD CONSTRAINT "food_entry_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_entry" ADD CONSTRAINT "food_entry_food_item_id_food_item_id_fk" FOREIGN KEY ("food_item_id") REFERENCES "public"."food_item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_serving" ADD CONSTRAINT "food_serving_food_item_id_food_item_id_fk" FOREIGN KEY ("food_item_id") REFERENCES "public"."food_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_meal" ADD CONSTRAINT "saved_meal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_meal_item" ADD CONSTRAINT "saved_meal_item_saved_meal_id_saved_meal_id_fk" FOREIGN KEY ("saved_meal_id") REFERENCES "public"."saved_meal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_meal_item" ADD CONSTRAINT "saved_meal_item_food_item_id_food_item_id_fk" FOREIGN KEY ("food_item_id") REFERENCES "public"."food_item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "food_entry_user_date_idx" ON "food_entry" USING btree ("user_id","local_date");--> statement-breakpoint
CREATE UNIQUE INDEX "food_item_source_uq" ON "food_item" USING btree ("source","source_id");--> statement-breakpoint
CREATE INDEX "food_item_barcode_idx" ON "food_item" USING btree ("barcode");--> statement-breakpoint
CREATE INDEX "food_item_recent_idx" ON "food_item" USING btree ("last_used_at");--> statement-breakpoint
CREATE INDEX "food_serving_item_idx" ON "food_serving" USING btree ("food_item_id");--> statement-breakpoint
CREATE INDEX "saved_meal_user_idx" ON "saved_meal" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "saved_meal_item_meal_idx" ON "saved_meal_item" USING btree ("saved_meal_id");