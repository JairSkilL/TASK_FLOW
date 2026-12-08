export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: Record<string, string>,
    public readonly code?: string,
  ) {
    super(message);
  }
}
