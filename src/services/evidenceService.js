import demo001 from '../mocks/evidence/P01-DEMO-001.json';
import demo002 from '../mocks/evidence/P01-DEMO-002.json';

const MOCK_CASES = {
  'P01-DEMO-001': demo001,
  'P01-DEMO-002': demo002,
};

const DATA_MODE = (import.meta.env.VITE_EVIDENCE_DATA_MODE || 'mock').toLowerCase();
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function isMockMode() {
  return DATA_MODE !== 'api';
}

/**
 * Fetch the case evidence payload matching JSON_Contract.json.
 * Switches between local mock JSON and GET /api/cases/{case_number}/evidence/ via VITE_EVIDENCE_DATA_MODE.
 */
export async function getEvidenceByCase(caseNumber) {
  const normalized = String(caseNumber || '').trim();
  if (!normalized) {
    throw new Error('Case number is required.');
  }

  if (isMockMode()) {
    await new Promise((resolve) => setTimeout(resolve, 120));
    const payload = MOCK_CASES[normalized];
    if (!payload) {
      const err = new Error(`Case "${normalized}" was not found.`);
      err.code = 'CASE_NOT_FOUND';
      throw err;
    }
    return structuredClone(payload);
  }

  const endpoint = `${API_BASE_URL}/api/cases/${encodeURIComponent(normalized)}/evidence/`;
  const response = await fetch(endpoint, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  if (response.status === 404) {
    const err = new Error(`Case "${normalized}" was not found.`);
    err.code = 'CASE_NOT_FOUND';
    throw err;
  }

  if (!response.ok) {
    throw new Error(`Failed to load evidence (${response.status} ${response.statusText}).`);
  }

  return response.json();
}

/**
 * Resolve a page image_url from the JSON contract to a browser-renderable URL.
 * In mock mode, maps /api/documents/{docId}/pages/{pageNum}/ -> /synthetic-pages/{docId}_p{pageNum}.png.
 */
export function resolvePageImageUrl(imageUrl, documentId, pageNumber) {
  if (isMockMode()) {
    if (documentId && pageNumber) {
      return `/synthetic-pages/${encodeURIComponent(documentId)}_p${pageNumber}.png`;
    }
    return '';
  }
  if (!imageUrl) return '';
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${API_BASE_URL}${imageUrl}`;
}

/**
 * Download the masked version of a document (never original/unmasked).
 * Uses download.status to verify availability before triggering download.
 */
export async function downloadMaskedDocument(doc) {
  if (!doc || !doc.masked_available) {
    throw new Error('Masked document is not available for this record.');
  }

  const downloadInfo = doc.download || {};
  if (downloadInfo.status !== 'available') {
    throw new Error('Masked document download is currently unavailable.');
  }

  const fileName = downloadInfo.file_name || `${doc.document_id}_masked`;
  const targetUrl = isMockMode()
    ? `/synthetic-downloads/${encodeURIComponent(fileName)}`
    : `${API_BASE_URL}${downloadInfo.download_url || ''}`;

  if (!targetUrl) {
    throw new Error('Download URL is missing.');
  }

  const response = await fetch(targetUrl, {
    method: 'GET',
    credentials: isMockMode() ? 'same-origin' : 'include',
  });

  if (!response.ok) {
    throw new Error(`Download failed (${response.status}).`);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Build the frontend viewer route for a document, optionally anchored to a page and citation.
 */
export function buildViewerUrl(doc, caseNumber, { pageNumber, citationId } = {}) {
  const basePath = doc?.viewer?.open_url || `/masked-documents/${encodeURIComponent(doc?.document_id || '')}`;
  const params = new URLSearchParams();
  if (caseNumber) params.set('case', caseNumber);
  if (pageNumber != null) params.set('page', String(pageNumber));
  if (citationId) params.set('citation', citationId);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
