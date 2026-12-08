import { Router } from 'express';
import { listNotifications, markAllRead, markRead } from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth';

export const notificationRoutes = Router();

notificationRoutes.use(authenticate(false));
notificationRoutes.get('/', listNotifications);
notificationRoutes.post('/read-all', markAllRead);
notificationRoutes.patch('/:id/read', markRead);
