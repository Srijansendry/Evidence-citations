# Backend Integration Guide — Evidence & Citations (Team 3)

This document specifies how the existing Django 5.2 + DRF backend (`backend/`) and Supabase PostgreSQL/Storage (`supabase/`) connect to the `frontend/` Evidence & Citations module without exposing secrets or unmasked patient documents.

---

## 1. Supabase Persistence (`case_evidence`)

- **Organization / Project:** `EPAM-LNCTWEB` / `AI_Prior_Authorization`
- **Proposed Migration:** [`proposed_case_evidence_migration.sql`](./proposed_case_evidence_migration.sql) (not executed)
- **Schema:**
  - `id`: `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `case_number`: `VARCHAR(50) UNIQUE NOT NULL REFERENCES public.claims_cases(case_number) ON DELETE CASCADE`
  - `evidence_json`: `JSONB NOT NULL` — stores the exact `JSON_Contract.json` payload for the case.
  - `created_at`, `updated_at`: `TIMESTAMPTZ NOT NULL DEFAULT now()`
- **RLS & Access Control:** Follows `supabase/migrations/20261203000004_lock_down_medical_data.sql`. RLS is enabled and all privileges are revoked from `PUBLIC`, `anon`, and `authenticated`. Only `service_role` (used by the Django backend) has `SELECT, INSERT, UPDATE`.

---

## 2. Document ID Mapping

- In `public.claim_documents`, each uploaded document has `doc_id` (UUID), `case_id` (UUID), `file_name`, and `preview_storage_paths` (`text[]`).
- When generating `evidence_json`, the backend maps each `claim_documents.doc_id` (or its external display identifier such as `DOC-101`) consistently across:
  - `clinical_facts[].citations[].document_id`
  - `documents[].document_id`
  - `documents[].viewer.open_url` (`/masked-documents/{document_id}`)
  - `documents[].pages[].image_url` (`/api/documents/{document_id}/pages/{page_number}/`)
  - `documents[].download.download_url` (`/api/documents/{document_id}/masked-download/`)

---

## 3. OCR-to-Citation Region Mapping & Normalized Coordinates

- `OCR_reader/ocr_pipeline.py` outputs `text_blocks[]` per page, where each block includes `block_id` and `bounding_box` as a 4-point pixel polygon `[[x1, y1], [x2, y2], [x3, y3], [x4, y4]]`.
- To convert a matched OCR block (or union of blocks for a multi-line quote) into normalized `0..1` coordinates for `citations[].regions[]`:
  1. Let `W` and `H` be the masked page image pixel dimensions (e.g., `1241 x 1754`).
  2. Compute axis-aligned bounds from the polygon(s):
     - `min_x = min(p[0] for p in polygon)`
     - `min_y = min(p[1] for p in polygon)`
     - `max_x = max(p[0] for p in polygon)`
     - `max_y = max(p[1] for p in polygon)`
  3. Normalize and clamp to `[0, 1]`:
     - `x = round(min_x / W, 4)`
     - `y = round(min_y / H, 4)`
     - `width = round((max_x - min_x) / W, 4)`
     - `height = round((max_y - min_y) / H, 4)`
- Multi-line or split passages emit multiple objects in `regions[]`; the frontend `<CitationHighlight />` SVG (`viewBox="0 0 1 1"`) renders all of them simultaneously.

---

## 4. API Endpoints

### Case-Level Evidence Endpoint
- **Route:** `GET /api/cases/{case_number}/evidence/`
- **Behavior:** Queries `public.case_evidence` by `case_number` and returns `evidence_json` verbatim matching `JSON_Contract.json`. Returns `404` if the case does not exist.

### Masked Page Image Endpoint
- **Route:** `GET /api/documents/{document_id}/pages/{page_number}/`
- **Behavior:** Reads the masked page PNG produced by `squad2_pii` from the private Supabase Storage bucket `processed-previews` (never `raw-medical-docs`). Streams `image/png` (or redirects via a short-lived signed URL). Returns `404` if `masked_available` is `false` or the page does not exist.

### Masked Document Download Endpoint
- **Route:** `GET /api/documents/{document_id}/masked-download/`
- **Behavior:** Serves the masked PDF (`application/pdf`, assembled from masked page images) or masked PNG (`image/png`) from `processed-previews` with `Content-Disposition: attachment; filename="<download.file_name>"`. Original unmasked files must **never** be served or fallen back to.

---

## 5. Secure Browser Access (No `X-API-Key` in Frontend)

- `backend/rfi_api/views.py` protects backend routes using `RFIAPIKeyPermission` (`X-API-Key` compared against `RFI_API_KEY`).
- **Rule:** Never place `RFI_API_KEY` in any `VITE_*` environment variable or browser bundle.
- **Recommended browser access pattern:**
  1. **BFF / Session Auth:** Team 5's Reviewer Dashboard authenticates reviewers via HTTP-only session cookies or JWTs; Django/BFF validates the reviewer session and injects `X-API-Key` (or uses `service_role` directly) server-side.
  2. **Vite Dev Proxy (local development only):** During local development, `vite.config.js` can proxy `/api/*` to the Django server, with a local proxy middleware injecting headers server-side if needed.
  3. **Frontend Toggle:** Set `VITE_EVIDENCE_DATA_MODE=api` and `VITE_API_BASE_URL` in `frontend/.env` to switch `evidenceService.js` from local mock JSON to live API calls with zero component changes.
