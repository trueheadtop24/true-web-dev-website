type ApiErrorPayload = { error?: string };

const TOKEN_KEY = 'tw_api_token_v1';

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string | undefined;

function toApiUrl(path: string): string {
  // Absolute URL already
  if (/^https?:\/\//i.test(path)) return path;

  const base = (API_BASE_URL ?? '').trim();
  if (!base) return path;

  const normalizedBase = base.replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (!token) {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  localStorage.setItem(TOKEN_KEY, token);
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as ApiErrorPayload;
    return data?.error || `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();

  const headers = new Headers(init?.headers ?? undefined);
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(toApiUrl(path), {
    ...init,
    headers,
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }

  return (await res.json()) as T;
}

export async function apiPostJson<T>(path: string, body: unknown): Promise<T> {
  return apiJson<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export async function apiPatchJson<T>(path: string, body: unknown): Promise<T> {
  return apiJson<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
}

export async function apiDeleteJson<T>(path: string): Promise<T> {
  return apiJson<T>(path, { method: 'DELETE' });
}
