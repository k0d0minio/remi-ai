CREATE TABLE "patient_meal_readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meal_id" uuid NOT NULL,
	"patient_id" uuid NOT NULL,
	"items" jsonb NOT NULL,
	"confirmed" jsonb,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unknown_food_terms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"term" text NOT NULL,
	"example" text DEFAULT '' NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "unknown_food_terms_count_check" CHECK ("unknown_food_terms"."count" >= 1)
);
--> statement-breakpoint
ALTER TABLE "remi_stage_records" ALTER COLUMN "attempt" SET DEFAULT 1;--> statement-breakpoint
ALTER TABLE "patient_meal_readings" ADD CONSTRAINT "patient_meal_readings_meal_id_patient_meal_entries_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."patient_meal_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_meal_readings" ADD CONSTRAINT "patient_meal_readings_patient_id_patient_profiles_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "patient_meal_readings_meal_idx" ON "patient_meal_readings" USING btree ("meal_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unknown_food_terms_term_idx" ON "unknown_food_terms" USING btree ("term");