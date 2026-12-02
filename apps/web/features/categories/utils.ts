import type { AdminCategory } from '../../lib/admin-api';

// Products store the category and subcategory slugs; show the names when we know them.
export const getCategoryLabel = (categories: AdminCategory[], slug: string, subSlug = ''): string => {
  const category = categories.find((item) => item.slug === slug);
  const sub = category?.subCategories.find((item) => item.slug === subSlug);
  return [category?.name ?? slug, sub?.name ?? subSlug].filter(Boolean).join(' / ');
};

// The app's built-in "show everything" category; the backend always lists it first.
export const EXPLORE_ALL_SLUG = 'explore-all';

export const SLUG_PATTERN = '[a-z0-9]+(-[a-z0-9]+)*';

export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// The category route has no type/size check upstream; keep each request under the 4 MB hosting body limit.
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Returns an error message, or null when the file is fine. */
export const validateImage = (file: File): string | null => {
  if (!IMAGE_TYPES.includes(file.type)) return `${file.name}: use a PNG, JPG or WebP image.`;
  if (file.size > MAX_IMAGE_BYTES) return `${file.name}: image must be 2 MB or smaller.`;
  return null;
};
