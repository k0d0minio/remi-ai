CREATE TABLE "remi_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"flow" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"protocol_version_id" uuid,
	"trigger" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "remi_runs_trigger_check" CHECK ("remi_runs"."trigger" in ('patient', 'cron', 'protocol-validated', 'profile-changed', 'operator')),
	CONSTRAINT "remi_runs_status_check" CHECK ("remi_runs"."status" in ('running', 'done', 'refused', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "remi_stage_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"stage" text NOT NULL,
	"attempt" integer DEFAULT 1 NOT NULL,
	"kind" text NOT NULL,
	"input_hash" text NOT NULL,
	"versions" jsonb NOT NULL,
	"output" jsonb,
	"checks" jsonb NOT NULL,
	"outcome" text NOT NULL,
	"tokens_in" integer,
	"tokens_out" integer,
	"cost_micros" integer,
	"duration_ms" integer,
	"actor" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "remi_stage_records_attempt_check" CHECK ("remi_stage_records"."attempt" >= 1),
	CONSTRAINT "remi_stage_records_kind_check" CHECK ("remi_stage_records"."kind" in ('code', 'model', 'person')),
	CONSTRAINT "remi_stage_records_outcome_check" CHECK ("remi_stage_records"."outcome" in ('pass', 'fail', 'retry', 'waiting'))
);
--> statement-breakpoint
ALTER TABLE "remi_runs" ADD CONSTRAINT "remi_runs_patient_id_patient_profiles_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "remi_runs" ADD CONSTRAINT "remi_runs_protocol_version_id_protocol_versions_id_fk" FOREIGN KEY ("protocol_version_id") REFERENCES "public"."protocol_versions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "remi_stage_records" ADD CONSTRAINT "remi_stage_records_run_id_remi_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."remi_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "remi_runs_patient_idx" ON "remi_runs" USING btree ("patient_id","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "remi_stage_records_run_stage_attempt_idx" ON "remi_stage_records" USING btree ("run_id","stage","attempt");