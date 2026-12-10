import { NavLink, Outlet, useLocation, Navigate } from 'react-router';
import { useJournalContext } from '../data/JournalProvider';

/** Signed-in shell: header navigation, preview notice and page outlet. */
export function Layout() {
  const { status, preview } = useJournalContext();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <p className="main" role="status">
        Loading your journal…
      </p>
    );
  }
  if (status === 'signedOut') {
    const returnTo = location.pathname + location.search;
    return <Navigate to={`/signin?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }

  return (
    <>
      {preview && (
        <div className="preview-banner">
          Preview mode: no account, and your journal is kept only in this browser.
        </div>
      )}
      <header className="app-header">
        <div className="app-header-inner">
          <NavLink to="/" className="brand">
            Daily Journal
          </NavLink>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>
              Today
            </NavLink>
            <NavLink to="/history">History</NavLink>
            <NavLink to="/customise">Customise</NavLink>
            <NavLink to="/account">Account</NavLink>
          </nav>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </>
  );
}
