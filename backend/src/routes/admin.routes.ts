import { Router } from 'express';
import { createTempPassword, listUsers, setActive } from '../controllers/admin.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

export const adminRoutes = Router();

adminRoutes.use(authenticate(false), requireAdmin);
adminRoutes.get('/users', listUsers);
adminRoutes.post('/users/:id/temp-password', createTempPassword);
adminRoutes.patch('/users/:id/active', setActive);
