ALTER TABLE "patient_profiles" ADD COLUMN "cook_saute" boolean;--> statement-breakpoint
ALTER TABLE "patient_profiles" ADD COLUMN "cook_raw_protein" boolean;--> statement-breakpoint
ALTER TABLE "patient_profiles" ADD COLUMN "cook_sauce" boolean;--> statement-breakpoint
ALTER TABLE "patient_profiles" ADD COLUMN "kitchen_equipment" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "patient_profiles" ADD COLUMN "cuisine_preferences" text[] DEFAULT '{}' NOT NULL;