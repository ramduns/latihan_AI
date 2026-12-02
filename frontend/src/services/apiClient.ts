/// <reference types="vite/client" />
import type { ApiErrorPayload } from '@/types/api';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Array<{ field: string; message: string }>;

  constructor(status: number, code: string, message: string, details?: Array<{ field: string; message: string }>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let accessTokenGetter: () => string | null = () => null;
let refreshTokenFn: (() => Promise<boolean>) | null = null;

export function configureAuthHooks(
  getAccessToken: () => string | null,
  onRefresh: () => Promise<boolean>,
): void {
  accessTokenGetter = getAccessToken;
  refreshTokenFn = onRefresh;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = accessTokenGetter();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && retryOn401 && refreshTokenFn && !path.startsWith('/auth/')) {
    const refreshed = await refreshTokenFn();
    if (refreshed) {
      return apiRequest<T>(path, options, false);
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errPayload = data as Partial<ApiErrorPayload>;
    throw new ApiError(
      response.status,
      errPayload.error?.code ?? 'API_ERROR',
      errPayload.error?.message ?? 'Terjadi kesalahan pada server.',
      errPayload.error?.details,
    );
  }

  return data as T;
}

export function uploadWithProgress<T>(
  path: string,
  formData: FormData,
  onProgress: (percent: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_URL}${path}`);
    xhr.withCredentials = true;

    const token = accessTokenGetter();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(xhr.responseText || '{}');
      } catch {
        // ignore parse error
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed as T);
      } else {
        const err = (parsed as Partial<ApiErrorPayload>).error;
        reject(
          new ApiError(
            xhr.status,
            err?.code ?? 'UPLOAD_ERROR',
            err?.message ?? 'Gagal mengunggah file.',
            err?.details,
          ),
        );
      }
    };

    xhr.onerror = () => {
      reject(new ApiError(0, 'NETWORK_ERROR', 'Koneksi terputus saat mengunggah file.'));
    };

    xhr.send(formData);
  });
}
