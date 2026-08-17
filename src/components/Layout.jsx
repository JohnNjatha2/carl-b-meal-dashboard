import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ROLE_LABELS = {
  field_staff: 'Field Staff',
  project_staff: 'Project / MEAL Staff',
  board: 'Board Member',
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true, icon: HomeIcon },
  { to: '/indicators', label: 'Indicators', icon: IndicatorIcon },
  { to: '/activities', label: 'Activities', icon: ActivityIcon },
  { to: '/log-entry', label: 'Log an Entry', icon: PlusIcon },
  { to: '/reports', label: 'Reports', icon: ReportIcon },
  { to: '/issues', label: 'Issues', icon: IssueIcon },
]

const PROJECT_STAFF_ONLY_ITEMS = [
  { to: '/data-quality', label: 'Data Quality', icon: DataQualityIcon },
]

export default function Layout() {
  const { profile, user, role, signOut } = useAuth()
  // Data Quality is MEAL-staff tooling — kept out of the nav for everyone
  // else so it stays invisible unless it's actually relevant.
  const navItems = role === 'project_staff' ? [...NAV_ITEMS, ...PROJECT_STAFF_ONLY_ITEMS] : NAV_ITEMS

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <strong>CARL-B MEAL</strong>
          <span>Kwetu Training Centre &middot; Kilifi</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="user-chip">
            {profile?.full_name || user?.email}
            {role && <span style={{ opacity: 0.7 }}>&middot; {ROLE_LABELS[role] || role}</span>}
          </div>
          <button className="signout" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <div className="main-area">
        <nav className="bottom-nav">
          {navItems.map(({ to, label, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'active' : ''}>
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function HomeIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></svg>
}
function IndicatorIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20V10M12 20V4M20 20v-7" /></svg>
}
function ActivityIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M8 2v4M16 2v4M3 9h18" /></svg>
}
function PlusIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>
}
function ReportIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2h9l5 5v15H6z" /><path d="M15 2v5h5M9 13h6M9 17h6" /></svg>
}
function IssueIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 9v4M12 17h.01" /><path d="M10.3 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L14.7 3.86a2 2 0 00-3.4 0z" /></svg>
}
function DataQualityIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg>
}
