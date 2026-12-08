export const MAX_FILES = 10;
export const MAX_SIZE = 5 * 1024 * 1024;
export const ALLOWED = /\.(pdf|docx?|xlsx?|txt|png|jpe?g|webp)$/i;
export const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp';
export const extOf = (name: string) => (name.split('.').pop() ?? '').toUpperCase();

export function fileProblem(file: File): string | null {
  if (!ALLOWED.test(file.name)) return `"${file.name}": tipo no permitido (PDF, Word, Excel, TXT o imagen)`;
  if (file.size > MAX_SIZE) return `"${file.name}" supera los 5 MB`;
  return null;
}
