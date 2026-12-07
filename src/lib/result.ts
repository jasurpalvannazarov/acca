export type Result<T> = {
  success: boolean;
  data: T | null;
  error: string | null;
  meta?: { total: number; page: number; limit: number };
};

export function ok<T>(data: T): Result<T> {
  return { success: true, data, error: null };
}

export function fail<T = never>(error: string): Result<T> {
  return { success: false, data: null, error };
}
