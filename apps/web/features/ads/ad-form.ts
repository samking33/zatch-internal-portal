// Ad labels and form rules. Plain module (not 'use client') so the server page can import the labels.
import type { AdminAd } from '../../lib/admin-api';
import { isValidObjectId } from '../../lib/format';

export const PLACEMENT_LABELS: Record<string, string> = {
  home_banner: 'Home banner',
  home_popup: 'Home popup',
  product_listing: 'Product list',
  search: 'Search',
  cart: 'Cart',
};

export const REDIRECT_LABELS: Record<string, string> = {
  none: 'Nothing',
  product: 'Product',
  category: 'Category',
  bit: 'Reel',
  external: 'Website',
};

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
// Upstream allows 5 MB, but the hosting body limit is ~4.5 MB.
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export type AdForm = {
  title: string;
  description: string;
  placement: string;
  redirectType: string;
  redirectValue: string;
  priority: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  image: File | null;
};

// datetime-local works in the browser's local time; the API wants ISO strings.
const toLocalInput = (iso: string): string => {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export const toForm = (ad: AdminAd | null): AdForm => ({
  title: ad?.title ?? '',
  description: ad?.description ?? '',
  placement: ad?.placement ?? '',
  redirectType: ad?.redirectType ?? 'none',
  redirectValue: ad?.redirectValue ?? '',
  priority: ad ? String(ad.priority) : '',
  startDate: ad ? toLocalInput(ad.startDate) : toLocalInput(new Date().toISOString()),
  endDate: ad ? toLocalInput(ad.endDate) : '',
  isActive: ad?.isActive ?? true,
  image: null,
});

// Mirrors admin/a_controller/adminAdController.js so most mistakes are caught before upload.
export const validate = (form: AdForm, isEdit: boolean): string | null => {
  if (!form.title.trim()) return 'Title is required.';
  if (!form.placement) return 'Placement is required.';
  if (!isEdit && !form.image) return 'Image is required.';
  if (form.image && !IMAGE_TYPES.includes(form.image.type)) return 'Image must be JPG, PNG or WebP.';
  if (form.image && form.image.size > MAX_IMAGE_BYTES) return 'Image must be 4 MB or smaller.';

  if (form.redirectType !== 'none') {
    const value = form.redirectValue.trim();
    if (!value) return 'Link target is required.';
    if (form.redirectType === 'external') {
      try {
        if (new URL(value).protocol !== 'https:') return 'Website link must start with https://.';
      } catch {
        return 'Website link is not a valid URL.';
      }
    } else if (!isValidObjectId(value)) {
      return 'Link target must be a 24-character ID.';
    }
  }

  if (form.priority) {
    const priority = Number(form.priority);
    if (!Number.isInteger(priority) || priority < 1 || priority > 1000) {
      return 'Priority must be a whole number from 1 to 1000.';
    }
  }

  const start = new Date(form.startDate);
  const end = new Date(form.endDate);
  if (Number.isNaN(start.getTime())) return 'Start date is required.';
  if (Number.isNaN(end.getTime())) return 'End date is required.';
  if (end <= start) return 'End date must be after the start date.';
  if ((!isEdit || form.isActive) && end <= new Date()) return 'End date must be in the future.';

  return null;
};

export const toFormData = (form: AdForm): FormData => {
  const data = new FormData();
  data.set('title', form.title.trim());
  data.set('description', form.description.trim());
  data.set('placement', form.placement);
  data.set('redirectType', form.redirectType);
  data.set('redirectValue', form.redirectType === 'none' ? '' : form.redirectValue.trim());
  if (form.priority) data.set('priority', form.priority);
  data.set('startDate', new Date(form.startDate).toISOString());
  data.set('endDate', new Date(form.endDate).toISOString());
  data.set('isActive', String(form.isActive));
  if (form.image) data.set('image', form.image);
  return data;
};
