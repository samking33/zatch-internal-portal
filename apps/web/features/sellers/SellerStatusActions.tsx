'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import type { AdminSeller } from '../../lib/admin-api';
import { apiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

type SellerAction = 'approve' | 'reject' | 'suspend' | 'activate';

type ActionConfig = {
  label: string;
  done: string;
  description: string;
  tone: 'approve' | 'reject';
  field?: { label: string; required: boolean };
};

const ACTIONS: Record<SellerAction, ActionConfig> = {
  approve: {
    label: 'Approve',
    done: 'Seller approved',
    description: 'The seller gets an email.',
    tone: 'approve',
    field: { label: 'Message (optional)', required: false },
  },
  reject: {
    label: 'Reject',
    done: 'Seller rejected',
    description: 'The seller gets an email with this reason.',
    tone: 'reject',
    field: { label: 'Reason', required: true },
  },
  suspend: {
    label: 'Suspend',
    done: 'Seller suspended',
    description: 'Their products and reels are hidden until you activate them.',
    tone: 'reject',
    field: { label: 'Reason', required: true },
  },
  activate: {
    label: 'Activate',
    done: 'Seller activated',
    description: 'Their in-stock products and reels go live again.',
    tone: 'approve',
  },
};

// Upstream: approve/reject only from pending or rejected; suspend = rejected + accountStatus
// disabled, which only the toggle route undoes. `active` is null in the seller list.
const getAvailableActions = (seller: AdminSeller): SellerAction[] => {
  if (seller.active === false) return ['activate'];
  if (seller.sellerStatus === 'pending') return ['approve', 'reject'];
  if (seller.sellerStatus === 'rejected') return ['approve'];
  if (seller.sellerStatus === 'approved' || seller.sellerStatus === 'active') return ['suspend'];
  return [];
};

const buildRequest = (action: SellerAction, sellerId: string, note: string) => {
  const message = note.trim();

  if (action === 'approve' || action === 'reject') {
    return {
      path: `/api/v1/admin/sellers/${sellerId}/approve`,
      body:
        action === 'approve'
          ? { status: 'approved', ...(message ? { approvalMessage: message } : {}) }
          : { status: 'rejected', rejectionMessage: message },
    };
  }

  return {
    path: `/api/v1/admin/sellers/${sellerId}/toggle`,
    body: action === 'suspend' ? { action: 'suspend', reason: message } : { action: 'activate' },
  };
};

type SellerStatusActionsProps = {
  seller: AdminSeller;
  /** Table rows use quiet buttons; the page header uses a primary button for the main action. */
  compact?: boolean;
};

export const SellerStatusActions = ({ seller, compact = false }: SellerStatusActionsProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [selected, setSelected] = useState<SellerAction | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const actions = getAvailableActions(seller);
  if (actions.length === 0) return null;

  const config = selected ? ACTIONS[selected] : null;
  const name = seller.businessName || seller.username || 'this seller';
  const noteId = `seller-note-${seller.id}`;

  const close = () => {
    setSelected(null);
    setNote('');
    setError(null);
  };

  const submit = async () => {
    if (!selected || pending) return;
    if (ACTIONS[selected].field?.required && !note.trim()) {
      setError('Reason is required.');
      return;
    }

    setPending(true);
    setError(null);
    try {
      const { path, body } = buildRequest(selected, seller.id, note);
      await apiClient(path, { method: 'PUT', body: JSON.stringify(body) });
      notify({ type: 'success', title: ACTIONS[selected].done });
      close();
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Something went wrong.');
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        {actions.map((action) => (
          <button
            key={action}
            type="button"
            className={
              !compact && (action === 'approve' || action === 'activate') ? 'btn-primary' : 'btn-ghost'
            }
            onClick={() => setSelected(action)}
          >
            {ACTIONS[action].label}
          </button>
        ))}
      </div>

      <ConfirmModal
        open={config !== null}
        title={config ? `${config.label} ${name}?` : ''}
        description={config?.description}
        confirmLabel={config?.label ?? ''}
        tone={config?.tone ?? 'default'}
        loading={pending}
        onConfirm={submit}
        onCancel={close}
      >
        {config?.field ? (
          <div>
            <label htmlFor={noteId} className="field-label">
              {config.field.label}
            </label>
            <textarea
              id={noteId}
              rows={3}
              maxLength={500}
              required={config.field.required}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="textarea-base w-full"
            />
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="alert-error">
            {error}
          </p>
        ) : null}
      </ConfirmModal>
    </>
  );
};
