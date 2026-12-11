import { Bell, Search, Home } from 'lucide-react';

export default function TopBar({ searchQuery, onSearchChange }) {
  return (
    <header className="topbar">
      <div className="topbar-breadcrumb">
        <Home size={14} aria-hidden="true" />
        <span>Workspace</span>
        <span aria-hidden="true">/</span>
        <strong>Evidence &amp; Citations</strong>
      </div>

      <div className="topbar-actions">
        <label className="topbar-search" aria-label="Filter clinical facts or documents">
          <Search size={14} color="#64748b" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search facts or documents..."
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
          />
        </label>

        <button
          type="button"
          className="btn"
          style={{ padding: '6px 8px' }}
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={16} />
        </button>

        <div className="topbar-avatar" aria-label="Reviewer A. Sharma">
          A
        </div>
      </div>
    </header>
  );
}
