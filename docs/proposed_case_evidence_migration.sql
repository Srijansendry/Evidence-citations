-- PROPOSED MIGRATION (NOT EXECUTED)
-- Target: Supabase PostgreSQL (Organization: EPAM-LNCTWEB, Project: AI_Prior_Authorization)
-- Follows repository RLS and access conventions from:
--   supabase/migrations/20261203000004_lock_down_medical_data.sql
--   database/team2_package_matching_records_schema.sql

CREATE TABLE IF NOT EXISTS public.case_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_number VARCHAR(50) UNIQUE NOT NULL
        REFERENCES public.claims_cases (case_number)
        ON DELETE CASCADE,
    evidence_json JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_case_evidence_case_number
    ON public.case_evidence (case_number);

-- Enforce strict RLS matching existing medical tables (service_role only; no direct anon/authenticated access)
ALTER TABLE public.case_evidence ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.case_evidence FROM PUBLIC;
REVOKE ALL ON TABLE public.case_evidence FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.case_evidence TO service_role;
