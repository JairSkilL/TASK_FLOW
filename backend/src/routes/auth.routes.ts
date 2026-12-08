import { Router } from 'express';
import { changePassword, login, logout, me, register } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimit';

export const authRoutes = Router();

authRoutes.post('/register', authLimiter, register);
authRoutes.post('/login', authLimiter, login);
authRoutes.post('/logout', logout);
// Estas dos rutas también las usa quien debe cambiar su clave temporal.
authRoutes.get('/me', authenticate(true), me);
authRoutes.post('/change-password', authenticate(true), changePassword);
