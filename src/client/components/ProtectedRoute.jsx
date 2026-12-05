import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { homeFor } from '../utils/routes.js';

/** UI convenience only. The backend enforces the real access rules on every API call. */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const location = useLocation();

  if (loading) return <p className="p-6 text-ink-soft">{t('common.loading')}</p>;
  if (!user) {
    const loginPath = roles?.includes('STATE_ADMIN') ? '/admin/login' : '/login';
    return <Navigate to={loginPath} replace state={{ from: location }} />;
  }
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  return children;
}
