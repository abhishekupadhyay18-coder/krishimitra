import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { originGuard } from './middleware/originGuard.js';
import healthRoutes from './routes/health.routes.js';
import devRoutes from './routes/dev.routes.js';
import authRoutes from './routes/auth.routes.js';
import recoveryRoutes from './routes/recovery.routes.js';
import profileRoutes from './routes/profile.routes.js';
import approvalRoutes from './routes/approval.routes.js';
import adminRoutes from './routes/admin.routes.js';
import expenseRoutes from './routes/expense.routes.js';
import workHistoryRoutes from './routes/workHistory.routes.js';
import familyRoutes from './routes/family.routes.js';
import familyAccessRoutes from './routes/familyAccess.routes.js';
import aiRoutes from './routes/ai.routes.js';
import weatherRoutes from './routes/weather.routes.js';
import schemesRoutes from './routes/schemes.routes.js';
import accountRoutes from './routes/account.routes.js';
import superAdminRoutes from './routes/superAdmin.routes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

const appOrigin = new URL(env.APP_URL).origin;
const appIsHttps = new URL(env.APP_URL).protocol === 'https:';
const GSI = 'https://accounts.google.com/gsi';

if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        // What "Sign in with Google" needs (Google Identity Services guide), and nothing more.
        'script-src': ["'self'", `${GSI}/client`],
        'frame-src': ["'self'", `${GSI}/`],
        'connect-src': ["'self'", `${GSI}/`],
        'style-src': ["'self'", "'unsafe-inline'", `${GSI}/style`],
        // blob: is used by the crop-photo preview.
        'img-src': ["'self'", 'data:', 'blob:'],
        // Only upgrade requests to https when the app itself is served over https (not for http://localhost).
        ...(appIsHttps ? {} : { 'upgrade-insecure-requests': null }),
      },
    },
    // Google's sign-in popup needs this (the default "same-origin" breaks it).
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
);
app.use(cors({ origin: appOrigin, credentials: true }));
app.use(originGuard(appOrigin));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

app.use('/api/health', healthRoutes);
if (env.NODE_ENV !== 'production') app.use('/api/dev', devRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/auth/recover', recoveryRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/approval', approvalRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/work-history', workHistoryRoutes);
app.use('/api/family', familyRoutes);
app.use('/api/family-access', familyAccessRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/schemes', schemesRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/super', superAdminRoutes);
app.use('/api', notFound);

if (env.NODE_ENV === 'production') {
  const clientDist = path.resolve(__dirname, '../../dist');
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(errorHandler);

export default app;
