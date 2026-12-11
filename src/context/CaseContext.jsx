import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const DEFAULT_CASE_NUMBER = 'P01-DEMO-001';

export const AVAILABLE_CASES = [
  { case_number: 'P01-DEMO-001', label: 'P01-DEMO-001 — City Care Hospital' },
  { case_number: 'P01-DEMO-002', label: 'P01-DEMO-002 — Metro Heart Institute' },
];

const CaseContext = createContext(null);

export function CaseProvider({ children, initialCaseNumber }) {
  const [selectedCaseNumber, setSelectedCaseNumberState] = useState(
    initialCaseNumber || DEFAULT_CASE_NUMBER
  );

  // Allow host dashboard prop updates to synchronize the context cleanly
  useEffect(() => {
    if (initialCaseNumber && initialCaseNumber !== selectedCaseNumber) {
      setSelectedCaseNumberState(initialCaseNumber);
    }
  }, [initialCaseNumber, selectedCaseNumber]);

  const setSelectedCaseNumber = useCallback((nextCaseNumber) => {
    if (typeof nextCaseNumber === 'string' && nextCaseNumber.trim()) {
      setSelectedCaseNumberState(nextCaseNumber.trim());
    }
  }, []);

  return (
    <CaseContext.Provider
      value={{
        selectedCaseNumber,
        setSelectedCaseNumber,
        availableCases: AVAILABLE_CASES,
      }}
    >
      {children}
    </CaseContext.Provider>
  );
}

export function useCaseContext() {
  const ctx = useContext(CaseContext);
  if (!ctx) {
    throw new Error('useCaseContext must be used inside a CaseProvider');
  }
  return ctx;
}
