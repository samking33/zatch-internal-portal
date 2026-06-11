import { formatDateInIst, formatDateTimeInIst } from '@zatch/shared';

export const formatRelativeTime = (value: Date | string): string => {
  const date = new Date(value);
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

export const formatShortDate = (value: Date | string): string => formatDateInIst(value);

export const formatFullDateTime = (value: Date | string): string => formatDateTimeInIst(value);

export const getInitials = (value: string): string =>
  value
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

export const clampPage = (value: string | undefined): number => {
  const n = parseInt(value ?? '1', 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
};

export const clampLimit = (value: string | undefined, max = 100): number => {
  const n = parseInt(value ?? '20', 10);
  if (!Number.isFinite(n) || n < 1) return 20;
  return Math.min(n, max);
};

export const isValidObjectId = (value: string): boolean =>
  /^[a-f\d]{24}$/i.test(value) || /^\d+$/.test(value);

export const truncateMiddle = (value: string, start = 8, end = 4): string => {
  if (value.length <= start + end + 3) {
    return value;
  }

  return `${value.slice(0, start)}...${value.slice(-end)}`;
};
