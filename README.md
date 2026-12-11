# ClaimReview — Evidence & Citations Frontend (Team 3)

Self-contained React + Vite frontend for **Sprint 3: Evidence Viewer & Citations**, styled to match Team 5's ClaimReview dashboard while keeping a clean integration boundary (`CaseProvider` + `EvidenceFeatureRoutes` in `src/App.jsx`).

---

## Run Instructions

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173/` in your browser.

### Production Build

```bash
cd frontend
npm run build
```

### Switching Between Mock Mode and Backend API Mode

Edit `frontend/.env`:

- `VITE_EVIDENCE_DATA_MODE=mock` (default) — reads local JSON from `src/mocks/evidence/*.json` and synthetic 1241×1754 masked page images from `public/synthetic-pages/`.
- `VITE_EVIDENCE_DATA_MODE=api` — calls `GET /api/cases/{case_number}/evidence/` via `VITE_API_BASE_URL` (no `X-API-Key` is ever placed in browser environment variables).

---

## Files Created

### Frontend Application (`frontend/`)
- `package.json`, `vite.config.js`, `index.html`, `.env.example`
- `src/main.jsx` — app entry point
- `src/App.jsx` — router and `EvidenceFeatureRoutes` integration boundary
- `src/styles/app.css` — ClaimReview light theme, layout, and viewer styles
- `src/context/CaseContext.jsx` — shared `selectedCaseNumber` / `setSelectedCaseNumber` context
- `src/services/evidenceService.js` — data-fetching, mock/API switch, URL resolution, and masked download service
- `src/mocks/evidence/P01-DEMO-001.json` — contract-compliant mock case + illustrative `MRI investigation completed` fact
- `src/mocks/evidence/P01-DEMO-002.json` — distinct cardiac case with multi-region citation, empty-citation fact, unavailable download, and `masked_available: false` document
- `src/components/layout/Sidebar.jsx`, `TopBar.jsx`, `DashboardLayout.jsx`
- `src/components/evidence/ClinicalFacts.jsx`
- `src/components/evidence/EvidenceCitations.jsx`
- `src/components/evidence/AvailableDocuments.jsx`
- `src/components/evidence/CitationHighlight.jsx`
- `src/components/evidence/DocumentViewer.jsx`
- `src/pages/EvidenceCitations.jsx`
- `src/pages/MaskedDocumentViewer.jsx`

### Synthetic Assets & Generator
- `scripts/generate_synthetic_assets.py` — generates 1241×1754 masked page PNGs (`public/synthetic-pages/*.png`) and downloadable masked PDFs/PNGs (`public/synthetic-downloads/*`) with quotes placed at exact normalized `regions` coordinates.

### Database & Integration Docs
- `docs/proposed_case_evidence_migration.sql` — proposed (not executed) Supabase `case_evidence` table + RLS migration
- `docs/BACKEND_INTEGRATION.md` — backend integration specification

---

## Verification Results

1. **Production Build (`npm run build`)**: Passed (`vite build`, 1603 modules transformed, 0 errors).
2. **Live Browser Verification (`http://localhost:5173/`)**:
   - **P01-DEMO-001 Initial Load**: Passed — loaded `City Care Hospital`, 4 clinical facts (including illustrative `MRI investigation completed`), side-by-side citations, and 5 Available Documents with zero console/network errors.
   - **Case Switch (`P01-DEMO-002`)**: Passed — updated to `Metro Heart Institute`, 4 clinical facts (including empty-citations fact), and 4 documents (`Download unavailable` and `Masked version missing` states).
   - **Citation New Tab & Viewer (`DOC-101`)**: Passed — opened `/masked-documents/DOC-101?case=P01-DEMO-001&page=2&citation=C-001`, rendered `Masked document` badge, `Page 2 of 5`, page pills, yellow SVG highlight aligned over the quote, zoom in/out/reset, highlight on/off toggle, and Previous/Next navigation.
   - **Multi-Region Highlight (`DOC-201`)**: Passed — rendered 2 yellow SVG highlight rectangles aligned over both lines of citation `C-201`.
   - **Error States**: Passed — verified unknown case (`?case=UNKNOWN-999`), invalid page (`?page=99`), invalid citation (`?citation=BAD-99`), and `masked_available: false` (`DOC-204`).
   - **Masked Downloads**: Passed — downloaded `MRI_Report_masked.pdf` and `Discharge_Summary_masked.png` with zero errors.

---

## Remaining Limitations

- **Synthetic Data:** Masked page images and downloadable files are synthetic 1241×1754 placeholders because the Sprint 3 backend endpoints (`GET /api/cases/{case_number}/evidence/`, `/api/documents/{document_id}/pages/{page_number}/`, `/api/documents/{document_id}/masked-download/`) and `case_evidence` table are not yet implemented in `backend/` or Supabase.
- **Team 5 Integration:** Sidebar items other than `Evidence & Citations` are non-navigable placeholders representing Team 5's Reviewer Dashboard shell.
- **API Mode:** `VITE_EVIDENCE_DATA_MODE=api` is wired in `evidenceService.js` but untested against a live backend until those endpoints are deployed.
