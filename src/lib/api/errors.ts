/** Error thrown for every non-2xx answer. Branch on `status` and `data`, never on `message` (R1). */
export class ApiError extends Error {
  readonly status: number;
  readonly data?: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

export const hasStatus = (e: unknown, status: number) =>
  isApiError(e) && e.status === status;

export interface InvalidField {
  key: string;
  code: string;
}

/** Structured data of a 400 on form answers. */
export function getInvalidFields(e: unknown): InvalidField[] {
  if (!isApiError(e) || e.status !== 400) return [];
  const d = e.data as { invalidFields?: unknown } | undefined;
  return Array.isArray(d?.invalidFields) ? (d.invalidFields as InvalidField[]) : [];
}

/** Structured data of a 403 on grant or role changes. */
export function getMissingKeys(e: unknown): string[] {
  if (!isApiError(e) || e.status !== 403) return [];
  const d = e.data as { missingKeys?: unknown } | undefined;
  return Array.isArray(d?.missingKeys) ? (d.missingKeys as string[]) : [];
}

/** Structured data of a 400 on assign: the chosen people the server refused. */
export function getInvalidUserIds(e: unknown): string[] {
  if (!isApiError(e) || e.status !== 400) return [];
  const d = e.data as { invalidUserIds?: unknown } | undefined;
  return Array.isArray(d?.invalidUserIds) ? (d.invalidUserIds as string[]) : [];
}
