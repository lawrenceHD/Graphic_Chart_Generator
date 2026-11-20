-- Additive and nullable: instant, no rewrite. Down (manual, forward-only tool): ALTER TABLE "analysis_runs" DROP COLUMN "heartbeat_at";
ALTER TABLE "analysis_runs" ADD COLUMN "heartbeat_at" timestamp with time zone;
