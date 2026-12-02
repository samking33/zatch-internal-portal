'use client';

import { useRef, useState, useTransition, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { normalizeCategory, pickFirstValue, type AdminCategory } from '../../lib/admin-api';
import { categoryApiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';
import { MAX_UPLOAD_BYTES, SLUG_PATTERN, slugify, validateImage } from './utils';

type SubRow = {
  key: string;
  /** Empty for a new subcategory. */
  id: string;
  originalName: string;
  name: string;
  slug: string;
  slugEdited: boolean;
  imageUrl: string;
  file: File | null;
};

const MAX_SUB_IMAGES = 10; // multer maxCount for subCategoryImages
const SLUG_REGEX = new RegExp(`^${SLUG_PATTERN}$`);
const EXTENSIONS: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

const getErrorMessage = (error: unknown): string => (error instanceof Error ? error.message : 'Request failed');

// Upstream matches subcategory images by index only when every entry has one; otherwise by
// file name == slug. Naming each file after its slug makes both rules pick the right image.
const appendSubCategories = (form: FormData, rows: Array<Pick<SubRow, 'id' | 'name' | 'slug' | 'file'>>) => {
  form.append(
    'subCategories',
    JSON.stringify(
      rows.map((row) =>
        row.id ? { _id: row.id, name: row.name.trim(), slug: row.slug } : { name: row.name.trim(), slug: row.slug },
      ),
    ),
  );
  rows.forEach((row) => {
    if (row.file) form.append('subCategoryImages', row.file, `${row.slug}.${EXTENSIONS[row.file.type] ?? 'jpg'}`);
  });
};

const ImageInput = ({
  id,
  label,
  onChange,
}: {
  id: string;
  label: string;
  onChange: (file: File | null, error: string | null) => void;
}) => (
  <div>
    <label htmlFor={id} className="field-label">
      {label}
    </label>
    <input
      id={id}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      className="block w-full text-sm"
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] ?? null;
        const problem = file ? validateImage(file) : null;
        if (problem) event.target.value = '';
        onChange(problem ? null : file, problem);
      }}
    />
  </div>
);

const Thumb = ({ url }: { url: string }) =>
  url ? <img src={url} alt="" className="h-10 w-10 shrink-0 rounded border border-border object-cover" /> : null;

export const CategoryEditor = ({ category }: { category?: AdminCategory }) => {
  const router = useRouter();
  const { notify } = useSession();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [rows, setRows] = useState<SubRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const nextKey = useRef(0);
  const isEdit = Boolean(category);
  const idPrefix = `category-${category?.id ?? 'new'}`;

  const newRow = (): SubRow => ({
    key: `new-${nextKey.current++}`,
    id: '',
    originalName: '',
    name: '',
    slug: '',
    slugEdited: false,
    imageUrl: '',
    file: null,
  });

  const openEditor = () => {
    setName(category?.name ?? '');
    setSlug(category?.slug ?? '');
    setSlugEdited(false);
    setImage(null);
    setRows(
      (category?.subCategories ?? []).map((sub) => ({
        key: sub.id,
        id: sub.id,
        originalName: sub.name,
        name: sub.name,
        slug: sub.slug,
        slugEdited: true,
        imageUrl: sub.imageUrl,
        file: null,
      })),
    );
    setError(null);
    setOpen(true);
  };

  const updateRow = (key: string, patch: Partial<SubRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const validate = (): string | null => {
    if (!name.trim()) return 'Name is required.';
    if (!SLUG_REGEX.test(slug)) return 'Slug can only use lowercase letters, numbers and dashes.';
    const seenSlugs = new Set<string>();
    const seenNames = new Set<string>();
    for (const row of rows) {
      if (!row.name.trim()) return 'Every subcategory needs a name.';
      if (!SLUG_REGEX.test(row.slug)) return `Subcategory slug "${row.slug}" can only use lowercase letters, numbers and dashes.`;
      if (seenSlugs.has(row.slug)) return `Two subcategories use the slug "${row.slug}".`;
      const lowerName = row.name.trim().toLowerCase();
      if (seenNames.has(lowerName)) return `Two subcategories are named "${row.name.trim()}".`;
      seenSlugs.add(row.slug);
      seenNames.add(lowerName);
    }
    const subFiles = rows.filter((row) => row.file);
    if (subFiles.length > MAX_SUB_IMAGES) return `Upload at most ${MAX_SUB_IMAGES} subcategory images at a time.`;
    const totalBytes = (image?.size ?? 0) + subFiles.reduce((sum, row) => sum + (row.file?.size ?? 0), 0);
    if (totalBytes > MAX_UPLOAD_BYTES) return 'Images add up to more than 4 MB. Upload fewer at a time.';
    return null;
  };

  const finish = (title: string) => {
    notify({ type: 'success', title });
    setOpen(false);
    router.refresh();
  };

  const create = async () => {
    const form = new FormData();
    form.append('name', name.trim());
    form.append('slug', slug);
    if (image) form.append('image', image);
    // Sub images go in a second request: on create, upstream matches them by index only.
    if (rows.length > 0) appendSubCategories(form, rows.map((row) => ({ ...row, file: null })));

    const { data } = await categoryApiClient('/api/v1/category', { method: 'POST', body: form });

    const files = new Map(rows.filter((row) => row.file).map((row) => [row.slug, row.file]));
    if (files.size === 0) return finish('Category created');

    const created = normalizeCategory(pickFirstValue(data, ['category']));
    try {
      if (!created.id) throw new Error('The new category was not returned.');
      const update = new FormData();
      appendSubCategories(
        update,
        created.subCategories.map((sub) => ({ id: sub.id, name: sub.name, slug: sub.slug, file: files.get(sub.slug) ?? null })),
      );
      await categoryApiClient(`/api/v1/category/${created.id}`, { method: 'PUT', body: update });
      finish('Category created');
    } catch (uploadError) {
      // The category exists now; keeping the form open would invite a duplicate create.
      notify({
        type: 'error',
        title: "Category created, but subcategory images didn't upload",
        description: getErrorMessage(uploadError),
      });
      setOpen(false);
      router.refresh();
    }
  };

  const update = async (current: AdminCategory) => {
    const form = new FormData();
    if (name.trim() !== current.name) form.append('name', name.trim());
    if (image) form.append('image', image);
    const subsChanged = rows.some((row) => !row.id || row.file || row.name.trim() !== row.originalName);
    // Send every subcategory: upstream moves the ones it receives to the end of the list.
    if (subsChanged) appendSubCategories(form, rows);

    if ([...form.keys()].length === 0) {
      setOpen(false);
      return;
    }

    await categoryApiClient(`/api/v1/category/${current.id}`, { method: 'PUT', body: form });
    finish('Category updated');
  };

  const submit = () => {
    const problem = validate();
    setError(problem);
    if (problem) return;

    startTransition(async () => {
      try {
        await (category ? update(category) : create());
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      }
    });
  };

  return (
    <>
      <button type="button" className={isEdit ? 'btn-ghost' : 'btn-primary'} onClick={openEditor}>
        {isEdit ? 'Edit' : 'Create category'}
      </button>

      <ConfirmModal
        open={open}
        title={category ? `Edit ${category.name}` : 'Create category'}
        confirmLabel={isEdit ? 'Save' : 'Create'}
        loading={isPending}
        onCancel={() => setOpen(false)}
        onConfirm={submit}
      >
        <div>
          <label htmlFor={`${idPrefix}-name`} className="field-label">
            Name
          </label>
          <input
            id={`${idPrefix}-name`}
            required
            maxLength={60}
            className="input-base w-full"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (!isEdit && !slugEdited) setSlug(slugify(event.target.value));
            }}
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-slug`} className="field-label">
            Slug
          </label>
          {/* Products store the slug, so it can't change after create. */}
          <input
            id={`${idPrefix}-slug`}
            required
            readOnly={isEdit}
            pattern={SLUG_PATTERN}
            maxLength={60}
            className="input-base w-full"
            value={slug}
            onChange={(event) => {
              setSlug(event.target.value.toLowerCase());
              setSlugEdited(true);
            }}
          />
        </div>

        <div className="flex items-end gap-3">
          <Thumb url={category?.imageUrl ?? ''} />
          <div className="min-w-0 flex-1">
            <ImageInput
              id={`${idPrefix}-image`}
              label={category?.imageUrl ? 'Replace image' : 'Image'}
              onChange={(file, problem) => {
                setImage(file);
                setError(problem);
              }}
            />
          </div>
        </div>

        <fieldset className="space-y-3">
          <legend className="section-title mb-2">Subcategories</legend>
          {rows.map((row, index) => (
            <div key={row.key} className="space-y-2 rounded-card border border-border p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${idPrefix}-sub-${row.key}-name`} className="field-label">
                    Name {index + 1}
                  </label>
                  <input
                    id={`${idPrefix}-sub-${row.key}-name`}
                    required
                    maxLength={60}
                    className="input-base w-full"
                    value={row.name}
                    onChange={(event) =>
                      updateRow(row.key, {
                        name: event.target.value,
                        ...(row.slugEdited ? {} : { slug: slugify(event.target.value) }),
                      })
                    }
                  />
                </div>
                <div>
                  <label htmlFor={`${idPrefix}-sub-${row.key}-slug`} className="field-label">
                    Slug {index + 1}
                  </label>
                  <input
                    id={`${idPrefix}-sub-${row.key}-slug`}
                    required
                    readOnly={Boolean(row.id)}
                    pattern={SLUG_PATTERN}
                    maxLength={60}
                    className="input-base w-full"
                    value={row.slug}
                    onChange={(event) =>
                      updateRow(row.key, { slug: event.target.value.toLowerCase(), slugEdited: true })
                    }
                  />
                </div>
              </div>
              <div className="flex items-end gap-3">
                <Thumb url={row.imageUrl} />
                <div className="min-w-0 flex-1">
                  <ImageInput
                    id={`${idPrefix}-sub-${row.key}-image`}
                    label={row.imageUrl ? `Replace image ${index + 1}` : `Image ${index + 1}`}
                    onChange={(file, problem) => {
                      updateRow(row.key, { file });
                      setError(problem);
                    }}
                  />
                </div>
                {/* There is no endpoint to delete a saved subcategory. */}
                {!row.id ? (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          <button type="button" className="btn-ghost" onClick={() => setRows((current) => [...current, newRow()])}>
            Add subcategory
          </button>
        </fieldset>

        {error ? (
          <p role="alert" className="alert-error">
            {error}
          </p>
        ) : null}
      </ConfirmModal>
    </>
  );
};
