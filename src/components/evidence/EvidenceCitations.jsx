import { ExternalLink, FileText } from 'lucide-react';

export default function EvidenceCitations({ citations, caseNumber }) {
  const list = Array.isArray(citations) ? citations : [];

  if (list.length === 0) {
    return (
      <div className="empty-state-inline">
        No linked citations for this clinical fact.
      </div>
    );
  }

  return (
    <div className="citations-list">
      {list.map((citation, index) => {
        const docId = citation?.document_id || '';
        const pageNum = citation?.page_number ?? 1;
        const citationId = citation?.citation_id || '';
        const fileName = citation?.file_name || 'Unknown document';

        const params = new URLSearchParams();
        if (caseNumber) params.set('case', caseNumber);
        params.set('page', String(pageNum));
        if (citationId) params.set('citation', citationId);

        const href = `/masked-documents/${encodeURIComponent(docId)}?${params.toString()}`;

        return (
          <a
            key={citationId || `${docId}-${pageNum}-${index}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="citation-item"
            title={citation?.quote ? `Quote: "${citation.quote}"` : `Open ${fileName} page ${pageNum}`}
          >
            <span className="citation-item-left">
              <FileText size={15} className="citation-icon" aria-hidden="true" />
              <span className="citation-label">
                {fileName} · Page {pageNum}
              </span>
            </span>
            <ExternalLink size={15} className="citation-icon" aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}
