CREATE TABLE "exercise" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_de" text,
	"equipment" text NOT NULL,
	"pattern" text,
	"primary_muscles" text[] DEFAULT '{}'::text[] NOT NULL,
	"secondary_muscles" text[] DEFAULT '{}'::text[] NOT NULL,
	"instructions" text[] DEFAULT '{}'::text[] NOT NULL,
	"cues" text[] DEFAULT '{}'::text[] NOT NULL,
	"mistakes" text[] DEFAULT '{}'::text[] NOT NULL,
	"substitutions" text[] DEFAULT '{}'::text[] NOT NULL,
	"images" text[] DEFAULT '{}'::text[] NOT NULL,
	"increment_kg" numeric(5, 2) DEFAULT '2.5' NOT NULL,
	"rest_seconds" integer DEFAULT 90 NOT NULL,
	"note" text,
	"source" text,
	"source_id" text,
	"license" text,
	"is_archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercise_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "planned_workout" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"template_id" uuid NOT NULL,
	"planned_date" date NOT NULL,
	"planned_time" time,
	"original_date" date NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"variant" text DEFAULT 'full' NOT NULL,
	"move_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedule_rule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"weekday" integer NOT NULL,
	"template_id" uuid NOT NULL,
	"preferred_time" time,
	"effective_from" date NOT NULL,
	"effective_to" date,
	CONSTRAINT "schedule_rule_weekday_range" CHECK ("schedule_rule"."weekday" BETWEEN 1 AND 7)
);
--> statement-breakpoint
CREATE TABLE "session_exercise" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"substituted_for_id" uuid,
	"sort" integer NOT NULL,
	"target_sets" integer NOT NULL,
	"rep_min" integer DEFAULT 0 NOT NULL,
	"rep_max" integer DEFAULT 0 NOT NULL,
	"time_min_seconds" integer,
	"time_max_seconds" integer,
	"rest_seconds" integer DEFAULT 90 NOT NULL,
	"skipped" boolean DEFAULT false NOT NULL,
	"pain_flag" boolean DEFAULT false NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "template_exercise" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"sort" integer NOT NULL,
	"working_sets" integer NOT NULL,
	"rep_min" integer DEFAULT 0 NOT NULL,
	"rep_max" integer DEFAULT 0 NOT NULL,
	"time_min_seconds" integer,
	"time_max_seconds" integer,
	"rest_seconds" integer,
	"is_main" boolean DEFAULT false NOT NULL,
	"notes" text,
	CONSTRAINT "template_exercise_sets_range" CHECK ("template_exercise"."working_sets" BETWEEN 1 AND 10),
	CONSTRAINT "template_exercise_reps_order" CHECK ("template_exercise"."rep_min" <= "template_exercise"."rep_max")
);
--> statement-breakpoint
CREATE TABLE "workout_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"planned_workout_id" uuid,
	"template_id" uuid,
	"template_name" text NOT NULL,
	"template_version" integer DEFAULT 1 NOT NULL,
	"local_date" date NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"status" text DEFAULT 'active' NOT NULL,
	"variant" text DEFAULT 'full' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_set" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_exercise_id" uuid NOT NULL,
	"set_index" integer NOT NULL,
	"set_type" text DEFAULT 'working' NOT NULL,
	"weight_kg" numeric(6, 2),
	"reps" integer,
	"duration_seconds" integer,
	"rir" numeric(3, 1),
	"completed" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp with time zone,
	"client_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workout_set_client_id_unique" UNIQUE("client_id"),
	CONSTRAINT "workout_set_index_positive" CHECK ("workout_set"."set_index" >= 1),
	CONSTRAINT "workout_set_weight_range" CHECK ("workout_set"."weight_kg" IS NULL OR ("workout_set"."weight_kg" BETWEEN 0 AND 500)),
	CONSTRAINT "workout_set_reps_range" CHECK ("workout_set"."reps" IS NULL OR ("workout_set"."reps" BETWEEN 0 AND 100)),
	CONSTRAINT "workout_set_duration_range" CHECK ("workout_set"."duration_seconds" IS NULL OR ("workout_set"."duration_seconds" BETWEEN 0 AND 3600)),
	CONSTRAINT "workout_set_rir_range" CHECK ("workout_set"."rir" IS NULL OR ("workout_set"."rir" BETWEEN 0 AND 10))
);
--> statement-breakpoint
CREATE TABLE "workout_template" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"focus" text,
	"sort" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workout_template_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "planned_workout" ADD CONSTRAINT "planned_workout_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_workout" ADD CONSTRAINT "planned_workout_template_id_workout_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."workout_template"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_rule" ADD CONSTRAINT "schedule_rule_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_rule" ADD CONSTRAINT "schedule_rule_template_id_workout_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."workout_template"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_exercise" ADD CONSTRAINT "session_exercise_session_id_workout_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."workout_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_exercise" ADD CONSTRAINT "session_exercise_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_exercise" ADD CONSTRAINT "session_exercise_substituted_for_id_exercise_id_fk" FOREIGN KEY ("substituted_for_id") REFERENCES "public"."exercise"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_exercise" ADD CONSTRAINT "template_exercise_template_id_workout_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."workout_template"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_exercise" ADD CONSTRAINT "template_exercise_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_session_planned_workout_id_planned_workout_id_fk" FOREIGN KEY ("planned_workout_id") REFERENCES "public"."planned_workout"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_session_template_id_workout_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."workout_template"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_set" ADD CONSTRAINT "workout_set_session_exercise_id_session_exercise_id_fk" FOREIGN KEY ("session_exercise_id") REFERENCES "public"."session_exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "planned_workout_origin_uq" ON "planned_workout" USING btree ("user_id","template_id","original_date");--> statement-breakpoint
CREATE INDEX "planned_workout_user_date_idx" ON "planned_workout" USING btree ("user_id","planned_date");--> statement-breakpoint
CREATE INDEX "schedule_rule_user_idx" ON "schedule_rule" USING btree ("user_id","effective_from");--> statement-breakpoint
CREATE INDEX "session_exercise_session_idx" ON "session_exercise" USING btree ("session_id","sort");--> statement-breakpoint
CREATE INDEX "template_exercise_template_idx" ON "template_exercise" USING btree ("template_id","sort");--> statement-breakpoint
CREATE INDEX "workout_session_user_date_idx" ON "workout_session" USING btree ("user_id","local_date");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_set_exercise_index_uq" ON "workout_set" USING btree ("session_exercise_id","set_index");