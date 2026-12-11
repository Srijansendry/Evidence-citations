import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileSearch, Building2, FolderCheck, Files, AlertCircle } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import ClinicalFacts from '../components/evidence/ClinicalFacts';
import EvidenceCitations from '../components/evidence/EvidenceCitations';
import AvailableDocuments from '../components/evidence/AvailableDocuments';
import { useCaseContext } from '../context/CaseContext';
import { getEvidenceByCase } from '../services/evidenceService';

export default function EvidenceCitationsPage() {
  const { selectedCaseNumber, setSelectedCaseNumber, availableCases } = useCaseContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const [evidence, setEvidence] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Sync URL ?case= param into CaseContext if present
  const urlCase = searchParams.get('case');
  useEffect(() => {
    if (urlCase && urlCase !== selectedCaseNumber) {
      setSelectedCaseNumber(urlCase);
    }
  }, [urlCase, selectedCaseNumber, setSelectedCaseNumber]);

  const activeCaseNumber = urlCase || selectedCaseNumber;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await getEvidenceByCase(activeCaseNumber);
        if (!cancelled) {
          setEvidence(data);
        }
      } catch (err) {
        if (!cancelled) {
          setEvidence(null);
          setError(err?.message || 'Failed to load case evidence.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [activeCaseNumber]);

  function handleCaseSelect(nextCase) {
    setSelectedCaseNumber(nextCase);
    setSearchParams({ case: nextCase });
  }

  const facts = useMemo(() => {
    const raw = Array.isArray(evidence?.clinical_facts) ? evidence.clinical_facts : [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (f) =>
        (f.name || '').toLowerCase().includes(q) ||
        (f.category || '').toLowerCase().includes(q) ||
        (f.source_text || '').toLowerCase().includes(q)
    );
  }, [evidence, searchQuery]);

  const documents = useMemo(() => {
    const raw = Array.isArray(evidence?.documents) ? evidence.documents : [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter((d) => (d.file_name || '').toLowerCase().includes(q));
  }, [evidence, searchQuery]);

  const isKnownDropdownCase = availableCases.some(
    (c) => c.case_number === activeCaseNumber
  );

  return (
    <DashboardLayout searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon" aria-hidden="true">
            <FileSearch size={22} />
          </div>
          <div>
            <h1 className="page-title">Evidence &amp; Citations</h1>
            <p className="page-subtitle">
              Inspect extracted clinical facts, source citations, and masked documents
            </p>
          </div>
        </div>

        <div className="case-controls">
          <label htmlFor="case-selector" className="case-select-label">
            Active Case
          </label>
          <select
            id="case-selector"
            className="case-select"
            value={isKnownDropdownCase ? activeCaseNumber : ''}
            onChange={(e) => handleCaseSelect(e.target.value)}
          >
            {!isKnownDropdownCase && (
              <option value="" disabled>
                {activeCaseNumber} (Unknown)
              </option>
            )}
            {availableCases.map((c) => (
              <option key={c.case_number} value={c.case_number}>
                {c.case_number}
              </option>
            ))}
          </select>

          <span className="pill pill-blue">In review</span>
        </div>
      </div>

      {loading && (
        <div className="section-card">
          <div className="loading-box" role="status" aria-live="polite">
            Loading clinical evidence for case <strong>{activeCaseNumber}</strong>...
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="alert-banner alert-error" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={18} aria-hidden="true" />
            <div>
              <strong>Unable to load case:</strong> {error}
            </div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => handleCaseSelect('P01-DEMO-001')}
          >
            Return to P01-DEMO-001
          </button>
        </div>
      )}

      {!loading && !error && evidence && (
        <>
          <div className="meta-strip">
            <div className="meta-item">
              <FolderCheck size={15} color="#0f766e" aria-hidden="true" />
              <span>Case:</span>
              <strong>{evidence.case_number}</strong>
            </div>
            <div className="meta-item">
              <Building2 size={15} color="#475569" aria-hidden="true" />
              <span>Hospital:</span>
              <strong>{evidence.hospital || 'Not specified'}</strong>
            </div>
            <div className="meta-item">
              <Files size={15} color="#475569" aria-hidden="true" />
              <span>
                <strong>{(evidence.clinical_facts || []).length}</strong> clinical facts ·{' '}
                <strong>{(evidence.documents || []).length}</strong> masked documents
              </span>
            </div>
            <div className="meta-spacer">
              <span className="pill pill-blue">Illustrative Demo Data</span>
            </div>
          </div>

          <section className="section-card" aria-labelledby="facts-citations-heading">
            <div className="section-header">
              <h2 id="facts-citations-heading" className="section-title">
                Clinical Facts &amp; Evidence Citations
              </h2>
              <span className="pill pill-slate">
                {facts.length} {facts.length === 1 ? 'fact' : 'facts'}
              </span>
            </div>

            {facts.length === 0 ? (
              <div className="empty-state">
                {searchQuery
                  ? 'No clinical facts match your search filter.'
                  : 'No clinical facts have been extracted for this case yet.'}
              </div>
            ) : (
              <>
                <div className="facts-citations-head" aria-hidden="true">
                  <div>Clinical Facts</div>
                  <div>Evidence Citations</div>
                </div>
                <div>
                  {facts.map((fact, idx) => (
                    <div key={fact.fact_id || idx} className="fact-row">
                      <ClinicalFacts fact={fact} />
                      <EvidenceCitations
                        citations={fact.citations}
                        caseNumber={evidence.case_number}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <AvailableDocuments
            documents={documents}
            caseNumber={evidence.case_number}
          />
        </>
      )}
    </DashboardLayout>
  );
}
