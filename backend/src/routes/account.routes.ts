import { Router } from 'express';
import { updateProfile, updateSettings } from '../controllers/account.controller';
import { authenticate } from '../middleware/auth';

export const accountRoutes = Router();

accountRoutes.use(authenticate(false));
accountRoutes.patch('/profile', updateProfile);
accountRoutes.patch('/settings', updateSettings);
