import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav, Header, RestTimer, Toast } from './components/ui';
import { Onboarding } from './pages/Settings';
import { useApp } from './store/useApp';

const Today = lazy(() => import('./pages/Today'));
const Train = lazy(() => import('./pages/Train'));
const Fuel = lazy(() => import('./pages/Fuel'));
const Progress = lazy(() => import('./pages/Progress'));
const Coach = lazy(() => import('./pages/Coach'));
const Guide = lazy(() => import('./pages/Guide'));
const Settings = lazy(() => import('./pages/Settings'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Shell() {
  return (
    <div className="app">
      <Header />
      <Suspense fallback={<p className="sec mut">Loading…</p>}>
        <Outlet />
      </Suspense>
      <BottomNav />
    </div>
  );
}

/** HashRouter keeps routing working on GitHub Pages and inside Capacitor without server rewrites. */
export default function App() {
  const hasProfile = useApp((s) => !!s.data.profile);
  return (
    <HashRouter>
      <ScrollToTop />
      {hasProfile ? (
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Today />} />
            <Route path="train" element={<Train />} />
            <Route path="fuel" element={<Fuel />} />
            <Route path="progress" element={<Progress />} />
            <Route path="coach" element={<Coach />} />
            <Route path="guide" element={<Guide />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      ) : (
        <div className="app"><Onboarding /></div>
      )}
      <RestTimer />
      <Toast />
    </HashRouter>
  );
}
