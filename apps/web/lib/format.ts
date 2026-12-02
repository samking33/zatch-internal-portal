import { formatDateInIst, formatDateTimeInIst } from '@zatch/shared';

type DateInput = Date | string | null | undefined;

/** Shown for any missing or invalid value. */
export const EMPTY_VALUE = '—';

const toValidDate = (value: DateInput): Date | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatRelativeTime = (value: DateInput): string => {
  const date = toValidDate(value);
  if (!date) return EMPTY_VALUE;

  const diffMs = date.getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / (1000 * 60));
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (Math.abs(diffMinutes) < 60) {
    return formatter.format(diffMinutes, 'minute');
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return formatter.format(diffHours, 'hour');
  }

  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return formatter.format(diffDays, 'day');
  }

  const diffMonths = Math.round(diffDays / 30);
  return formatter.format(diffMonths, 'month');
};

export const formatShortDate = (value: DateInput): string => {
  const date = toValidDate(value);
  return date ? formatDateInIst(date) : EMPTY_VALUE;
};

export const formatFullDateTime = (value: DateInput): string => {
  const date = toValidDate(value);
  return date ? formatDateTimeInIst(date) : EMPTY_VALUE;
};

export const clampPage = (value: string | undefined): number => {
  const n = parseInt(value ?? '1', 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
};

export const clampLimit = (value: string | undefined, max = 100): number => {
  const n = parseInt(value ?? '20', 10);
  if (!Number.isFinite(n) || n < 1) return 20;
  return Math.min(n, max);
};

// The backend calls findById / new ObjectId on these and answers 500 for anything else.
export const isValidObjectId = (value: string): boolean => /^[a-f\d]{24}$/i.test(value);

// The backend feeds search straight into a Mongo $regex; escape it so "(" or "+" match literally.
export const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
