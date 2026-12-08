import { Router } from 'express';
import { getStats } from '../controllers/stats.controller';
import { authenticate } from '../middleware/auth';

export const statsRoutes = Router();

statsRoutes.get('/', authenticate(false), getStats);
