import type { Attachment } from './types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly errors: Record<string, string> = {},
    public readonly code?: string,
  ) {
    super(message);
  }
}

async function request(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor');
  }
}

async function read<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new ApiError(res.status, data?.message ?? 'El servidor no está disponible', data?.errors ?? {}, data?.code);
  }
  return data as T;
}

export async function api<T = void>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await request(path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return read<T>(res);
}

// El archivo viaja como cuerpo binario y el nombre en la cabecera X-Filename.
export async function uploadFile(taskId: string, file: File): Promise<Attachment> {
  const res = await request(`/tasks/${taskId}/attachments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'X-Filename': encodeURIComponent(file.name) },
    body: file,
  });
  return (await read<{ attachment: Attachment }>(res)).attachment;
}
