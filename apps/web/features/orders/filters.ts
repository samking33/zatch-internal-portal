import { buildSearchParams } from '../../lib/admin-api';
import { isValidObjectId } from '../../lib/format';

// Query-string parsing shared by the order pages. Every value is checked against the
// backend's allowed set before it is sent upstream.

export type SearchParams = Record<string, string | string[] | undefined>;

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'ready_to_ship',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
  'refunded',
] as const;

// adminShippingController refuses shipping edits for these.
export const SHIPPING_LOCKED_STATUSES: readonly string[] = ['delivered', 'cancelled', 'refunded', 'returned'];

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'] as const;
export const ORDER_TYPES = ['COD', 'Prepaid'] as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const readParam = (params: SearchParams, key: string): string => {
  const value = params[key];
  return typeof value === 'string' ? value.trim() : '';
};

export const readEnum = <T extends string>(params: SearchParams, key: string, allowed: readonly T[]): T | '' => {
  const value = readParam(params, key);
  return allowed.find((item) => item === value) ?? '';
};

// Upstream builds `new ObjectId(id)` from these and returns 500 on anything else.
export const readObjectId = (params: SearchParams, key: string): string => {
  const value = readParam(params, key);
  return isValidObjectId(value) ? value : '';
};

export const readDate = (params: SearchParams, key: string): string => {
  const value = readParam(params, key);
  return DATE.test(value) && !Number.isNaN(Date.parse(value)) ? value : '';
};

export const readSearch = (params: SearchParams): string => readParam(params, 'search').slice(0, 100);

/** Drops empty values so links and pagination keep only active filters. */
export const compactParams = (params: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== ''));

export const buildHref = (path: string, params: Record<string, string>): string => {
  const query = buildSearchParams(params);
  return query ? `${path}?${query}` : path;
};

/** Rupee amount typed into a form: a finite number ≥ 0, rounded to paise, else null. */
export const parseRupees = (value: string): number | null => {
  if (value.trim() === '') return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) / 100 : null;
};
