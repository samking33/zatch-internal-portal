'use client';

import { useState, useTransition, type MouseEvent } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { DataTable } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { OverflowMenu } from '../../components/OverflowMenu';
import { QueryPagination } from '../../components/QueryPagination';
import { StatusBadge } from '../../components/StatusBadge';
import {
  AD_PLACEMENTS,
  AD_REDIRECT_TYPES,
  type AdminAd,
  type AdminPagination,
} from '../../lib/admin-api';
import { apiClient } from '../../lib/api-client';
import { formatShortDate } from '../../lib/format';
import { useSession } from '../../lib/hooks/useSession';
import {
  IMAGE_TYPES,
  PLACEMENT_LABELS,
  REDIRECT_LABELS,
  toForm,
  toFormData,
  validate,
  type AdForm,
} from './ad-form';

const placementLabel = (value: string) => PLACEMENT_LABELS[value] ?? value;

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

type AdFormModalProps = {
  open: boolean;
  ad: AdminAd | null;
  onClose: () => void;
};

const AdFormModal = ({ open, ad, onClose }: AdFormModalProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [form, setForm] = useState<AdForm>(() => toForm(ad));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const isEdit = ad !== null;

  const set = <K extends keyof AdForm>(key: K, value: AdForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = () => {
    const problem = validate(form, isEdit);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);

    startTransition(async () => {
      try {
        await apiClient(isEdit ? `/api/v1/admin/ads/${ad.id}` : '/api/v1/admin/ads', {
          method: isEdit ? 'PUT' : 'POST',
          body: toFormData(form),
        });
        notify({ type: 'success', title: isEdit ? 'Ad saved' : 'Ad created' });
        onClose();
        router.refresh();
      } catch (requestError) {
        setError(errorMessage(requestError, isEdit ? "Couldn't save the ad." : "Couldn't create the ad."));
      }
    });
  };

  const idPrefix = ad ? `ad-${ad.id}` : 'ad-new';

  return (
    <ConfirmModal
      open={open}
      title={isEdit ? 'Edit ad' : 'Create ad'}
      confirmLabel={isEdit ? 'Save' : 'Create ad'}
      loading={pending}
      onCancel={onClose}
      onConfirm={submit}
    >
      <div>
        <label htmlFor={`${idPrefix}-title`} className="field-label">
          Title
        </label>
        <input
          id={`${idPrefix}-title`}
          required
          maxLength={120}
          value={form.title}
          onChange={(event) => set('title', event.target.value)}
          className="input-base w-full"
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-description`} className="field-label">
          Description
        </label>
        <textarea
          id={`${idPrefix}-description`}
          maxLength={500}
          rows={2}
          value={form.description}
          onChange={(event) => set('description', event.target.value)}
          className="textarea-base w-full"
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-image`} className="field-label">
          {isEdit ? 'Replace image' : 'Image'}
        </label>
        <input
          id={`${idPrefix}-image`}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          required={!isEdit}
          onChange={(event) => set('image', event.target.files?.[0] ?? null)}
          className="block w-full text-sm"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-placement`} className="field-label">
            Placement
          </label>
          <select
            id={`${idPrefix}-placement`}
            required
            value={form.placement}
            onChange={(event) => set('placement', event.target.value)}
            className="select-base w-full"
          >
            <option value="">Choose</option>
            {AD_PLACEMENTS.map((placement) => (
              <option key={placement} value={placement}>
                {PLACEMENT_LABELS[placement]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-priority`} className="field-label">
            Priority
          </label>
          <input
            id={`${idPrefix}-priority`}
            type="number"
            min={1}
            max={1000}
            step={1}
            placeholder="999"
            value={form.priority}
            onChange={(event) => set('priority', event.target.value)}
            className="input-base w-full"
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-redirect-type`} className="field-label">
            Opens
          </label>
          <select
            id={`${idPrefix}-redirect-type`}
            value={form.redirectType}
            onChange={(event) => set('redirectType', event.target.value)}
            className="select-base w-full"
          >
            {AD_REDIRECT_TYPES.map((type) => (
              <option key={type} value={type}>
                {REDIRECT_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        {form.redirectType !== 'none' ? (
          <div>
            <label htmlFor={`${idPrefix}-redirect-value`} className="field-label">
              {form.redirectType === 'external' ? 'Website link' : `${REDIRECT_LABELS[form.redirectType] ?? 'Target'} ID`}
            </label>
            <input
              id={`${idPrefix}-redirect-value`}
              type={form.redirectType === 'external' ? 'url' : 'text'}
              required
              placeholder={form.redirectType === 'external' ? 'https://' : undefined}
              value={form.redirectValue}
              onChange={(event) => set('redirectValue', event.target.value)}
              className="input-base w-full"
            />
          </div>
        ) : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-start`} className="field-label">
            Starts
          </label>
          <input
            id={`${idPrefix}-start`}
            type="datetime-local"
            required
            value={form.startDate}
            onChange={(event) => set('startDate', event.target.value)}
            className="input-base w-full"
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-end`} className="field-label">
            Ends
          </label>
          <input
            id={`${idPrefix}-end`}
            type="datetime-local"
            required
            value={form.endDate}
            onChange={(event) => set('endDate', event.target.value)}
            className="input-base w-full"
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-primary">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(event) => set('isActive', event.target.checked)}
        />
        Active
      </label>
      {error ? (
        <p role="alert" className="alert-error">
          {error}
        </p>
      ) : null}
    </ConfirmModal>
  );
};

export const CreateAdButton = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        Create ad
      </button>
      {/* Remount on each open so the form starts empty. */}
      {open ? <AdFormModal open ad={null} onClose={() => setOpen(false)} /> : null}
    </>
  );
};

const closeMenu = (event: MouseEvent<HTMLElement>) =>
  event.currentTarget.closest('details')?.removeAttribute('open');

type AdsTableProps = {
  ads: AdminAd[];
  pagination: AdminPagination;
  params: Record<string, string>;
  filtered: boolean;
};

export const AdsTable = ({ ads, pagination, params, filtered }: AdsTableProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [editing, setEditing] = useState<AdminAd | null>(null);
  const [deleting, setDeleting] = useState<AdminAd | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const toggle = (ad: AdminAd) =>
    startTransition(async () => {
      try {
        await apiClient(`/api/v1/admin/ads/${ad.id}/toggle`, { method: 'PUT' });
        notify({ type: 'success', title: ad.isActive ? 'Ad turned off' : 'Ad turned on' });
        router.refresh();
      } catch (error) {
        notify({ type: 'error', title: errorMessage(error, "Couldn't update the ad.") });
      }
    });

  const remove = () => {
    if (!deleting) return;
    setDeleteError(null);
    startTransition(async () => {
      try {
        await apiClient(`/api/v1/admin/ads/${deleting.id}`, { method: 'DELETE' });
        notify({ type: 'success', title: 'Ad deleted' });
        setDeleting(null);
        router.refresh();
      } catch (error) {
        setDeleteError(errorMessage(error, "Couldn't delete the ad."));
      }
    });
  };

  return (
    <>
      <DataTable
        data={ads}
        getRowKey={(ad) => ad.id}
        resultCount={`${pagination.total} ${pagination.total === 1 ? 'ad' : 'ads'}`}
        emptyState={<EmptyState title={filtered ? 'No ads match these filters' : 'No ads'} />}
        footer={
          <QueryPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            pageSize={pagination.limit}
            params={params}
          />
        }
        columns={[
          {
            key: 'ad',
            header: 'Ad',
            render: (ad) => (
              <div className="flex min-w-0 items-center gap-3">
                {ad.imageUrl ? (
                  <img src={ad.imageUrl} alt="" className="h-10 w-10 shrink-0 rounded object-cover" />
                ) : null}
                <span className="font-medium text-primary">{ad.title}</span>
              </div>
            ),
          },
          {
            key: 'placement',
            header: 'Placement',
            priority: 'secondary',
            render: (ad) => placementLabel(ad.placement),
          },
          { key: 'status', header: 'Status', render: (ad) => <StatusBadge status={ad.status} /> },
          {
            key: 'dates',
            header: 'Runs',
            priority: 'tertiary',
            render: (ad) => `${formatShortDate(ad.startDate)} – ${formatShortDate(ad.endDate)}`,
          },
          { key: 'priority', header: 'Priority', priority: 'tertiary', render: (ad) => ad.priority },
          {
            key: 'impressions',
            header: 'Views',
            priority: 'tertiary',
            render: (ad) => ad.impressions.toLocaleString('en-IN'),
          },
          {
            key: 'clicks',
            header: 'Clicks',
            priority: 'tertiary',
            render: (ad) => ad.clicks.toLocaleString('en-IN'),
          },
          { key: 'ctr', header: 'CTR', priority: 'secondary', render: (ad) => `${ad.ctr}%` },
          {
            key: 'actions',
            header: 'Actions',
            priority: 'action',
            render: (ad) => (
              <OverflowMenu label={`Actions for ${ad.title}`}>
                <button
                  type="button"
                  className="menu-action"
                  disabled={pending}
                  onClick={(event) => {
                    closeMenu(event);
                    setEditing(ad);
                  }}
                >
                  Edit
                </button>
                {ad.status !== 'expired' ? (
                  <button
                    type="button"
                    className="menu-action"
                    disabled={pending}
                    onClick={(event) => {
                      closeMenu(event);
                      toggle(ad);
                    }}
                  >
                    {ad.isActive ? 'Turn off' : 'Turn on'}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="menu-action-danger"
                  disabled={pending}
                  onClick={(event) => {
                    closeMenu(event);
                    setDeleteError(null);
                    setDeleting(ad);
                  }}
                >
                  Delete
                </button>
              </OverflowMenu>
            ),
          },
        ]}
      />

      {editing ? (
        <AdFormModal key={editing.id} open ad={editing} onClose={() => setEditing(null)} />
      ) : null}

      <ConfirmModal
        open={deleting !== null}
        title={`Delete ${deleting?.title ?? 'ad'}?`}
        confirmLabel="Delete"
        tone="reject"
        loading={pending}
        onCancel={() => setDeleting(null)}
        onConfirm={remove}
      >
        {deleteError ? (
          <p role="alert" className="alert-error">
            {deleteError}
          </p>
        ) : null}
      </ConfirmModal>
    </>
  );
};
