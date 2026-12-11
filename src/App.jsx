import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CaseProvider } from './context/CaseContext';
import EvidenceCitationsPage from './pages/EvidenceCitations';
import MaskedDocumentViewerPage from './pages/MaskedDocumentViewer';

export function EvidenceFeatureRoutes({ initialCaseNumber }) {
  return (
    <CaseProvider initialCaseNumber={initialCaseNumber}>
      <Routes>
        <Route path="/" element={<EvidenceCitationsPage />} />
        <Route path="/evidence-citations" element={<EvidenceCitationsPage />} />
        <Route
          path="/masked-documents/:documentId"
          element={<MaskedDocumentViewerPage />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </CaseProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <EvidenceFeatureRoutes />
    </BrowserRouter>
  );
}
