import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { I18nProvider, useI18n } from './context/I18nContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ApprovedOnly from './components/ApprovedOnly.jsx';
import AppShell from './components/AppShell.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RecoverAccountPage from './pages/RecoverAccountPage.jsx';
import FamilyLoginPage from './pages/FamilyLoginPage.jsx';
import FamilyHomePage from './pages/FamilyHomePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AiHelpPage from './pages/AiHelpPage.jsx';
import WeatherPage from './pages/WeatherPage.jsx';
import SchemesPage from './pages/SchemesPage.jsx';
import ProfitLossPage from './pages/ProfitLossPage.jsx';
import WorkHistoryPage from './pages/WorkHistoryPage.jsx';
import FamilyPage from './pages/FamilyPage.jsx';
import HelplinePage from './pages/HelplinePage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AdminReviewPage from './pages/AdminReviewPage.jsx';
import DevPage from './pages/DevPage.jsx';
import { homeFor } from './utils/routes.js';

function RootRedirect() {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  if (loading) return <p className="p-6 text-ink-soft">{t('common.loading')}</p>;
  return <Navigate to={user ? homeFor(user) : '/login'} replace />;
}

function SuperAdminPlaceholder() {
  const { t } = useI18n();
  return (
    <AppShell title={t('super.title')}>
      <p>{t('super.placeholder')}</p>
    </AppShell>
  );
}

const farmer = (element) => <ProtectedRoute roles={['FARMER']}>{element}</ProtectedRoute>;
const approvedFarmer = (titleKey, element) => (
  <ProtectedRoute roles={['FARMER']}>
    <ApprovedOnlyPage titleKey={titleKey}>{element}</ApprovedOnlyPage>
  </ProtectedRoute>
);

// Resolves the page title in the selected language, then applies the approval lock.
function ApprovedOnlyPage({ titleKey, children }) {
  const { t } = useI18n();
  return <ApprovedOnly title={t(titleKey)}>{children}</ApprovedOnly>;
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <BrowserRouter>
          <AuthProvider>
            <NotificationProvider>
              <Routes>
                <Route path="/" element={<RootRedirect />} />
                <Route path="/login" element={<LoginPage portal="farmer" />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/admin/login" element={<LoginPage portal="admin" />} />
                <Route path="/forgot" element={<RecoverAccountPage />} />
                <Route path="/family" element={<FamilyLoginPage />} />
                <Route path="/family/home" element={<FamilyHomePage />} />

                <Route path="/app" element={farmer(<DashboardPage />)} />
                <Route path="/app/profile" element={farmer(<ProfilePage />)} />
                <Route path="/app/ai" element={approvedFarmer('nav.ai', <AiHelpPage />)} />
                <Route path="/app/weather" element={approvedFarmer('nav.weather', <WeatherPage />)} />
                <Route path="/app/schemes" element={approvedFarmer('nav.schemes', <SchemesPage />)} />
                <Route path="/app/profit-loss" element={approvedFarmer('nav.profitLoss', <ProfitLossPage />)} />
                <Route path="/app/work" element={approvedFarmer('nav.work', <WorkHistoryPage />)} />
                <Route path="/app/family" element={approvedFarmer('nav.family', <FamilyPage />)} />
                <Route path="/app/helpline" element={approvedFarmer('nav.helpline', <HelplinePage />)} />

                <Route path="/admin" element={<ProtectedRoute roles={['STATE_ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />
                <Route path="/admin/farmers/:id" element={<ProtectedRoute roles={['STATE_ADMIN']}><AdminReviewPage /></ProtectedRoute>} />
                <Route path="/super" element={<ProtectedRoute roles={['SUPER_ADMIN']}><SuperAdminPlaceholder /></ProtectedRoute>} />

                {import.meta.env.DEV && <Route path="/dev" element={<DevPage />} />}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </NotificationProvider>
          </AuthProvider>
        </BrowserRouter>
      </I18nProvider>
    </ThemeProvider>
  );
}
