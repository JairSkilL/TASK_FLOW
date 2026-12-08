import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// Frena ataques de fuerza bruta: 10 intentos fallidos por IP y correo cada 15 minutos.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : '';
    return `${ipKeyGenerator(req.ip ?? '')}:${email}`;
  },
  message: { message: 'Demasiados intentos. Espera unos minutos.' },
});
