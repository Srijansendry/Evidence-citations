import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function DashboardLayout({ children, searchQuery, onSearchChange }) {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Sidebar />
      <div className="main-column">
        <TopBar searchQuery={searchQuery} onSearchChange={onSearchChange} />
        <main id="main-content" className="page-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
