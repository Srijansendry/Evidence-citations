import { useEffect, useState, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import DocumentViewer from '../components/evidence/DocumentViewer';
import { useCaseContext } from '../context/CaseContext';
import { getEvidenceByCase } from '../services/evidenceService';

export default function MaskedDocumentViewerPage() {
  const { documentId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedCaseNumber, setSelectedCaseNumber } = useCaseContext();

  const caseParam = searchParams.get('case') || selectedCaseNumber || 'P01-DEMO-001';
  const rawPageParam = searchParams.get('page');
  const citationParam = searchParams.get('citation');

  const [evidence, setEvidence] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (caseParam && caseParam !== selectedCaseNumber) {
      setSelectedCaseNumber(caseParam);
    }
  }, [caseParam, selectedCaseNumber, setSelectedCaseNumber]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await getEvidenceByCase(caseParam);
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
  }, [caseParam]);

  const doc = useMemo(() => {
    const docs = Array.isArray(evidence?.documents) ? evidence.documents : [];
    return docs.find((d) => d.document_id === documentId) || null;
  }, [evidence, documentId]);

  const { activeCitation, citationWarning } = useMemo(() => {
    if (!citationParam || !evidence) {
      return { activeCitation: null, citationWarning: '' };
    }
    const facts = Array.isArray(evidence.clinical_facts) ? evidence.clinical_facts : [];
    for (const fact of facts) {
      const cits = Array.isArray(fact.citations) ? fact.citations : [];
      const found = cits.find((c) => c.citation_id === citationParam);
      if (found) {
        if (found.document_id !== documentId) {
          return {
            activeCitation: null,
            citationWarning: `Citation ${citationParam} belongs to ${found.document_id}, not ${documentId}. Showing document without highlight.`,
          };
        }
        return {
          activeCitation: {
            ...found,
            factName: fact.name,
            factCategory: fact.category,
          },
          citationWarning: '',
        };
      }
    }
    return {
      activeCitation: null,
      citationWarning: `Citation "${citationParam}" was not found in case ${caseParam}. Showing document without highlight.`,
    };
  }, [citationParam, evidence, documentId, caseParam]);

  const totalPages = doc
    ? doc.document_type === 'PDF'
      ? doc.page_count || (doc.pages || []).length || 1
      : 1
    : 1;

  const parsedPage = rawPageParam ? Number(rawPageParam) : 1;
  const isValidPage =
    Number.isInteger(parsedPage) && parsedPage >= 1 && parsedPage <= totalPages;
  const currentPage = isValidPage ? parsedPage : 1;
  const pageError =
    doc && rawPageParam && !isValidPage
      ? `Invalid page number "${rawPageParam}". This document has ${totalPages} ${
          totalPages === 1 ? 'page' : 'pages'
        }.`
      : '';

  function handlePageChange(nextPage) {
    const next = new URLSearchParams(searchParams);
    next.set('case', caseParam);
    next.set('page', String(nextPage));
    setSearchParams(next);
  }

  if (loading) {
    return (
      <div className="viewer-shell">
        <div className="loading-box" role="status" aria-live="polite">
          Loading masked document <strong>{documentId}</strong>...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="viewer-shell" style={{ padding: '32px' }}>
        <div className="alert-banner alert-error" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Link to="/" className="btn">
            Back to Evidence &amp; Citations
          </Link>
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="viewer-shell" style={{ padding: '32px' }}>
        <div className="alert-banner alert-error" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={18} aria-hidden="true" />
            <span>
              Document <strong>{documentId}</strong> was not found in case{' '}
              <strong>{caseParam}</strong>.
            </span>
          </div>
          <Link to={`/?case=${encodeURIComponent(caseParam)}`} className="btn">
            Back to Evidence &amp; Citations
          </Link>
        </div>
      </div>
    );
  }

  if (!doc.masked_available) {
    return (
      <div className="viewer-shell" style={{ padding: '32px' }}>
        <div className="alert-banner alert-error" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={18} aria-hidden="true" />
            <span>
              Masked version for <strong>{doc.file_name || documentId}</strong> is not available.
              Original unmasked documents cannot be served.
            </span>
          </div>
          <Link to={`/?case=${encodeURIComponent(caseParam)}`} className="btn">
            Back to Evidence &amp; Citations
          </Link>
        </div>
      </div>
    );
  }

  return (
    <DocumentViewer
      doc={doc}
      caseNumber={caseParam}
      currentPage={currentPage}
      onPageChange={handlePageChange}
      activeCitation={activeCitation}
      citationWarning={citationWarning}
      pageError={pageError}
    />
  );
}
