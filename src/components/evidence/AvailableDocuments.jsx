import { useState } from 'react';
import { Download, ExternalLink, FileText, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { buildViewerUrl, downloadMaskedDocument } from '../../services/evidenceService';

export default function AvailableDocuments({ documents, caseNumber }) {
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState('');

  const list = Array.isArray(documents) ? documents : [];

  async function handleDownload(doc) {
    setDownloadError('');
    setDownloadingId(doc.document_id);
    try {
      await downloadMaskedDocument(doc);
    } catch (err) {
      setDownloadError(err?.message || 'Unable to download masked document.');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <section className="section-card" aria-labelledby="available-documents-heading">
      <div className="section-header">
        <h2 id="available-documents-heading" className="section-title">
          Available Documents
        </h2>
        <span className="pill pill-slate">
          {list.length} {list.length === 1 ? 'document' : 'documents'} · Masked only
        </span>
      </div>

      {downloadError && (
        <div className="alert-banner alert-error" style={{ margin: '14px 20px 0' }} role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} aria-hidden="true" />
            <span>{downloadError}</span>
          </div>
          <button
            type="button"
            className="btn"
            style={{ padding: '4px 10px', fontSize: '12px' }}
            onClick={() => setDownloadError('')}
          >
            Dismiss
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <div className="empty-state">No masked documents are available for this case.</div>
      ) : (
        <div className="documents-list">
          {list.map((doc) => {
            const isPdf = doc.document_type === 'PDF';
            const isMaskedAvailable = Boolean(doc.masked_available);
            const downloadStatus = doc.download?.status || 'unavailable';
            const canDownload = isMaskedAvailable && downloadStatus === 'available';
            const openHref = buildViewerUrl(doc, caseNumber);
            const isDownloading = downloadingId === doc.document_id;

            return (
              <div key={doc.document_id} className="document-row">
                <div className="document-info">
                  <div
                    className={`doc-type-badge ${isPdf ? 'doc-type-pdf' : 'doc-type-image'}`}
                    aria-hidden="true"
                  >
                    {isPdf ? <FileText size={17} /> : <ImageIcon size={17} />}
                  </div>

                  <div>
                    <div className="document-name">
                      {doc.file_name || doc.document_id}
                      {isPdf && typeof doc.page_count === 'number'
                        ? ` · ${doc.page_count} ${doc.page_count === 1 ? 'page' : 'pages'}`
                        : ''}
                    </div>
                    <div className="document-sub">
                      <span>{isPdf ? 'PDF' : 'PNG'}</span>
                      <span>•</span>
                      <span>{doc.document_id}</span>
                      {doc.is_illustrative && (
                        <span className="pill pill-blue" style={{ padding: '1px 8px', fontSize: '11px' }}>
                          Illustrative
                        </span>
                      )}
                      {!isMaskedAvailable && (
                        <span className="pill pill-red" style={{ padding: '1px 8px', fontSize: '11px' }}>
                          Masked version missing
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="document-actions">
                  {isMaskedAvailable ? (
                    <a
                      href={openHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn"
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      <span>Open in new tab</span>
                    </a>
                  ) : (
                    <button type="button" className="btn" disabled title="Masked version not available">
                      <ExternalLink size={14} aria-hidden="true" />
                      <span>Open in new tab</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!canDownload || isDownloading}
                    onClick={() => handleDownload(doc)}
                    title={
                      canDownload
                        ? `Download ${doc.download?.file_name || 'masked file'}`
                        : 'Masked download unavailable'
                    }
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>
                      {isDownloading
                        ? 'Downloading...'
                        : canDownload
                        ? 'Download masked version'
                        : 'Download unavailable'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
