import { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Highlighter,
  Download,
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import CitationHighlight from './CitationHighlight';
import {
  downloadMaskedDocument,
  resolvePageImageUrl,
} from '../../services/evidenceService';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.2;
const ZOOM_STEP = 0.2;
const BASE_PAGE_WIDTH = 780;

export default function DocumentViewer({
  doc,
  caseNumber,
  currentPage,
  onPageChange,
  activeCitation,
  citationWarning,
  pageError,
}) {
  const [zoom, setZoom] = useState(1);
  const [showHighlight, setShowHighlight] = useState(true);
  const [imgStatus, setImgStatus] = useState('loading');
  const [retryToken, setRetryToken] = useState(0);
  const [downloadError, setDownloadError] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  const isPdf = doc?.document_type === 'PDF';
  const pages = Array.isArray(doc?.pages) ? doc.pages : [];
  const totalPages = isPdf ? doc?.page_count || pages.length || 1 : 1;

  const pageEntry =
    pages.find((p) => Number(p.page_number) === Number(currentPage)) || null;

  const resolvedImgSrc = pageEntry
    ? resolvePageImageUrl(pageEntry.image_url, doc?.document_id, currentPage)
    : '';

  const imgSrc =
    resolvedImgSrc && retryToken > 0
      ? `${resolvedImgSrc}${resolvedImgSrc.includes('?') ? '&' : '?'}retry=${retryToken}`
      : resolvedImgSrc;

  useEffect(() => {
    setImgStatus(imgSrc ? 'loading' : 'error');
  }, [imgSrc, currentPage, doc?.document_id]);

  const highlightRegions =
    activeCitation &&
    Number(activeCitation.page_number) === Number(currentPage) &&
    activeCitation.document_id === doc?.document_id
      ? activeCitation.regions || []
      : [];

  const canDownload =
    Boolean(doc?.masked_available) && doc?.download?.status === 'available';

  async function handleDownload() {
    setDownloadError('');
    setIsDownloading(true);
    try {
      await downloadMaskedDocument(doc);
    } catch (err) {
      setDownloadError(err?.message || 'Download failed.');
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="viewer-shell">
      <header className="viewer-topbar">
        <div className="viewer-title-group">
          <h1 className="viewer-filename">{doc?.file_name || doc?.document_id}</h1>
          {caseNumber && <span className="pill pill-slate">Case: {caseNumber}</span>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className="pill pill-slate">Synthetic masked image</span>
          <span className="pill pill-green">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Masked document</span>
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canDownload || isDownloading}
            onClick={handleDownload}
          >
            <Download size={14} aria-hidden="true" />
            <span>
              {isDownloading
                ? 'Downloading...'
                : canDownload
                ? 'Download masked'
                : 'Download unavailable'}
            </span>
          </button>
        </div>
      </header>

      <div className="viewer-toolbar" role="toolbar" aria-label="Document viewer controls">
        <div className="viewer-toolbar-group">
          {isPdf ? (
            <>
              <button
                type="button"
                className="btn"
                disabled={currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
              >
                <ChevronLeft size={15} aria-hidden="true" />
                <span>Previous</span>
              </button>

              <span className="viewer-page-indicator">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                className="btn"
                disabled={currentPage >= totalPages}
                onClick={() => onPageChange(currentPage + 1)}
              >
                <span>Next</span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </>
          ) : (
            <span className="viewer-page-indicator">Single-page masked PNG</span>
          )}
        </div>

        <div className="viewer-toolbar-group">
          <button
            type="button"
            className="btn"
            aria-label="Zoom out"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))}
          >
            <ZoomOut size={15} aria-hidden="true" />
            <span>Zoom Out</span>
          </button>

          <span className="viewer-page-indicator" aria-live="polite">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            className="btn"
            aria-label="Zoom in"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))}
          >
            <ZoomIn size={15} aria-hidden="true" />
            <span>Zoom In</span>
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => setZoom(1)}
            disabled={zoom === 1}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset</span>
          </button>

          {activeCitation && (
            <button
              type="button"
              className={`btn ${showHighlight ? 'btn-primary' : ''}`}
              aria-pressed={showHighlight}
              onClick={() => setShowHighlight((v) => !v)}
            >
              <Highlighter size={14} aria-hidden="true" />
              <span>Highlight: {showHighlight ? 'On' : 'Off'}</span>
            </button>
          )}
        </div>
      </div>

      <main className={`viewer-workspace ${activeCitation ? '' : 'no-sidebar'}`}>
        <div>
          {downloadError && (
            <div className="alert-banner alert-error" role="alert">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} aria-hidden="true" />
                <span>{downloadError}</span>
              </div>
              <button type="button" className="btn" onClick={() => setDownloadError('')}>
                Dismiss
              </button>
            </div>
          )}

          {citationWarning && (
            <div className="alert-banner alert-warning" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{citationWarning}</span>
              </div>
            </div>
          )}

          {pageError ? (
            <div className="alert-banner alert-error" role="alert">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} aria-hidden="true" />
                <span>{pageError}</span>
              </div>
              <button type="button" className="btn" onClick={() => onPageChange(1)}>
                Go to Page 1
              </button>
            </div>
          ) : (
            <div className="viewer-canvas-card">
              <div className="viewer-scroll-area">
                {!imgSrc || imgStatus === 'error' ? (
                  <div className="empty-state" style={{ background: '#fff', borderRadius: '10px', width: '100%' }}>
                    <AlertCircle size={28} color="#b91c1c" style={{ marginBottom: '8px' }} />
                    <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                      Unable to load masked page image
                    </div>
                    <p style={{ margin: '0 0 14px', color: '#475569' }}>
                      The masked preview for page {currentPage} could not be rendered.
                    </p>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setImgStatus('loading');
                        setRetryToken((t) => t + 1);
                      }}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      <span>Retry</span>
                    </button>
                  </div>
                ) : (
                  <div
                    className="viewer-page-stage"
                    style={{ width: `${Math.round(BASE_PAGE_WIDTH * zoom)}px` }}
                  >
                    {imgStatus === 'loading' && (
                      <div className="loading-box" style={{ minWidth: '400px' }}>
                        Loading masked page {currentPage}...
                      </div>
                    )}
                    <img
                      src={imgSrc}
                      alt={`Masked ${doc?.file_name || 'document'} page ${currentPage}`}
                      className="viewer-page-img"
                      style={{ display: imgStatus === 'loading' ? 'none' : 'block' }}
                      onLoad={() => setImgStatus('loaded')}
                      onError={() => setImgStatus('error')}
                    />
                    {imgStatus === 'loaded' && (
                      <CitationHighlight
                        regions={highlightRegions}
                        visible={showHighlight}
                      />
                    )}
                  </div>
                )}
              </div>

              {isPdf && totalPages > 1 && (
                <div className="viewer-pills-bar" aria-label="Page navigation">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`page-pill ${p === currentPage ? 'is-active' : ''}`}
                      onClick={() => onPageChange(p)}
                      aria-current={p === currentPage ? 'page' : undefined}
                    >
                      Page {p}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {activeCitation && (
          <aside className="citation-detail-card" aria-label="Citation details">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="pill pill-amber">Citation {activeCitation.citation_id}</span>
              <span className="pill pill-slate">
                {(activeCitation.regions || []).length}{' '}
                {(activeCitation.regions || []).length === 1 ? 'region' : 'regions'}
              </span>
            </div>

            {activeCitation.factName && (
              <div style={{ marginTop: '14px' }}>
                <div className="fact-category" style={{ display: 'inline-block', marginBottom: '6px' }}>
                  {String(activeCitation.factCategory || 'CLINICAL_FACT').replace(/_/g, ' ')}
                </div>
                <div style={{ fontWeight: 700, fontSize: '15px' }}>{activeCitation.factName}</div>
              </div>
            )}

            <div className="citation-quote-box">
              <strong>Cited passage (Page {activeCitation.page_number}):</strong>
              <div style={{ marginTop: '6px' }}>“{activeCitation.quote}”</div>
            </div>

            {Number(activeCitation.page_number) !== Number(currentPage) && (
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', marginTop: '14px' }}
                onClick={() => onPageChange(Number(activeCitation.page_number))}
              >
                Jump to cited page ({activeCitation.page_number})
              </button>
            )}
          </aside>
        )}
      </main>
    </div>
  );
}
