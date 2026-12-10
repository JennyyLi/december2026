import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import type { Backend } from './data/backend';
import { JournalProvider } from './data/JournalProvider';
import { AccountPage } from './pages/AccountPage';
import { CustomisePage } from './pages/CustomisePage';
import { DayPage } from './pages/DayPage';
import { HistoryPage } from './pages/HistoryPage';
import { SignInPage } from './pages/SignInPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/signin" element={<SignInPage />} />
      <Route element={<Layout />}>
        <Route index element={<DayPage />} />
        <Route path="day/:date" element={<DayPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="customise" element={<CustomisePage />} />
        <Route path="customise/:fieldId" element={<CustomisePage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App({ backend }: { backend?: Backend }) {
  return (
    <JournalProvider backend={backend}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </JournalProvider>
  );
}
