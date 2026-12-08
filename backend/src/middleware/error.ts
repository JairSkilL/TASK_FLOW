import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/httpError';

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ message: 'Ruta no encontrada' });
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message, errors: error.details, code: error.code });
    return;
  }

  const known = error as { code?: number; type?: string };
  if (known?.code === 11000) {
    res.status(409).json({ message: 'Ese correo o teléfono ya está registrado' });
    return;
  }
  if (known?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'El cuerpo de la petición no es un JSON válido' });
    return;
  }
  if (known?.type === 'entity.too.large') {
    res.status(413).json({ message: 'El archivo o la petición es demasiado grande' });
    return;
  }

  // El detalle queda en el log del servidor; al cliente no se le expone.
  console.error(error);
  res.status(500).json({ message: 'Error interno del servidor' });
}
