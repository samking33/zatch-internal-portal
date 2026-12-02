'use client';

import type { ApiErrorResponse, ApiSuccessResponse } from '@zatch/shared';

import {
  getApiErrorMessage,
  parseJsonResponse,
  type SessionLoginData,
} from './admin-api';

const ADMIN_PROXY_URL = '/api/admin';
const ORDERS_PROXY_URL = '/api/orders';
const CATEGORY_PROXY_URL = '/api/category';
const PRODUCT_PROXY_URL = '/api/product';

type ApiClientInit = RequestInit;

const normalizeProxyPath = (prefixPattern: RegExp) => (path: string): string => {
  const trimmedPath = path.trim();

  if (!trimmedPath) {
    return '';
  }

  const [pathname = '', search = ''] = trimmedPath.split('?');
  const normalizedPathname = pathname.replace(prefixPattern, '').replace(/^\/+/, '');

  const resolvedPath = normalizedPathname ? `/${normalizedPathname}` : '';

  return search ? `${resolvedPath}?${search}` : resolvedPath;
};

const createProxyClient = (proxyUrl: string, prefixPattern: RegExp) => {
  const normalizePath = normalizeProxyPath(prefixPattern);

  return async <T = unknown>(path: string, init: ApiClientInit = {}): Promise<ApiSuccessResponse<T>> => {
    const headers = new Headers(init.headers);

    // FormData needs the browser to set multipart Content-Type with its boundary.
    if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${proxyUrl}${normalizePath(path)}`, {
      ...init,
      headers,
      credentials: 'include',
    });

    const payload = await parseJsonResponse(response);

    if (!response.ok || payload.success === false) {
      throw new Error(getApiErrorMessage(payload, 'Request failed'));
    }

    return {
      success: true,
      data: payload as T,
    };
  };
};

export const apiClient = createProxyClient(ADMIN_PROXY_URL, /^\/?api\/v1\/admin\/?/i);
export const ordersApiClient = createProxyClient(ORDERS_PROXY_URL, /^\/?api\/v1\/orders\/?/i);
export const categoryApiClient = createProxyClient(CATEGORY_PROXY_URL, /^\/?api\/v1\/category\/?/i);
export const productApiClient = createProxyClient(PRODUCT_PROXY_URL, /^\/?api\/v1\/product\/?/i);

export const loginWithPassword = async (
  phone: string,
  countryCode: string,
  password: string,
): Promise<SessionLoginData> => {
  const response = await fetch('/api/session/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ phone, countryCode, password }),
  });

  const payload = (await response.json()) as ApiSuccessResponse<SessionLoginData> | ApiErrorResponse;

  if (!response.ok || !payload.success) {
    throw new Error(payload.success ? 'Login failed' : payload.error);
  }

  return payload.data;
};
