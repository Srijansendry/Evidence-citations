import { NavLink } from 'react-router-dom';
import {
  LayoutGrid,
  FolderOpen,
  BookOpen,
  FileSearch,
  ShieldCheck,
  BarChart3,
  Settings,
  ShieldPlus,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Overview', icon: LayoutGrid, to: null },
  { label: 'Cases', icon: FolderOpen, to: null },
  { label: 'Evidence Library', icon: BookOpen, to: null },
  { label: 'Evidence & Citations', icon: FileSearch, to: '/' },
  { label: 'Policy Rules', icon: ShieldCheck, to: null },
  { label: 'Reports', icon: BarChart3, to: null },
  { label: 'Settings', icon: Settings, to: null },
];

export default function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Primary sidebar">
      <div>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon" aria-hidden="true">
            <ShieldPlus size={18} />
          </div>
          <span>ClaimReview</span>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            if (item.to) {
              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'is-active' : ''}`
                  }
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            }
            return (
              <span
                key={item.label}
                className="sidebar-link is-placeholder"
                title="Managed by Team 5 Reviewer Dashboard"
                aria-disabled="true"
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </span>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-user">
        <div className="sidebar-avatar" aria-hidden="true">
          AS
        </div>
        <div>
          <div className="sidebar-user-name">A. Sharma</div>
          <div className="sidebar-user-role">Claims Reviewer</div>
        </div>
      </div>
    </aside>
  );
}
