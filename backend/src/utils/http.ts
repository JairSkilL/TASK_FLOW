import type { Request } from 'express';

// En Express 5 un parámetro de ruta puede tipar como string o lista.
export function param(req: Request, name: string): string {
  const value = req.params[name];
  return typeof value === 'string' ? value : '';
}

// Minutos de diferencia con UTC del navegador (Lima = 300), tal como los da Date.getTimezoneOffset().
export function parseTz(req: Request): number {
  const tz = Number(req.query.tz);
  return Number.isFinite(tz) && Math.abs(tz) <= 840 ? tz : 0;
}

// Día local (AAAA-MM-DD) de un instante, para un huso dado.
export function dayKey(ms: number, tz: number): string {
  return new Date(ms - tz * 60000).toISOString().slice(0, 10);
}
