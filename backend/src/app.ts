import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFound } from './middleware/error';
import { accountRoutes } from './routes/account.routes';
import { adminRoutes } from './routes/admin.routes';
import { authRoutes } from './routes/auth.routes';
import { notificationRoutes } from './routes/notification.routes';
import { statsRoutes } from './routes/stats.routes';
import { taskRoutes } from './routes/task.routes';

export const app = express();

app.set('trust proxy', env.trustProxy);
app.use(helmet());
app.use(express.json({ limit: '300kb' })); // 300 kb: alcanza para la foto de perfil recortada
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/auth', authRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);
