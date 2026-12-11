import { Calendar } from 'lucide-react';

function formatCategory(category) {
  return String(category || 'CLINICAL_FACT').replace(/_/g, ' ');
}

export default function ClinicalFacts({ fact }) {
  if (!fact) return null;

  return (
    <div className="clinical-fact-cell">
      <div className="fact-meta">
        <span className="fact-category">{formatCategory(fact.category)}</span>
        {fact.is_illustrative && (
          <span className="pill pill-blue" title="Illustrative demo fact">
            Illustrative
          </span>
        )}
        {fact.event_date && (
          <span className="fact-date">
            <Calendar size={12} aria-hidden="true" />
            <span>{fact.event_date}</span>
          </span>
        )}
      </div>

      <h3 className="fact-name">{fact.name || 'Unnamed clinical fact'}</h3>
      {fact.source_text && (
        <p className="fact-source-text">{fact.source_text}</p>
      )}
    </div>
  );
}
