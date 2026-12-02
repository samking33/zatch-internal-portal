'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { apiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

type TargetStatus = 'active' | 'inactive' | 'pending';

type ProductStatusActionsProps = {
  productId: string;
  productName: string;
  status: string;
  /** `row` shows only the most likely next step; `detail` shows every allowed change. */
  variant?: 'row' | 'detail';
};

const getTargets = (status: string, variant: 'row' | 'detail'): TargetStatus[] => {
  if (variant === 'row') {
    if (status === 'pending' || status === 'inactive') return ['active'];
    if (status === 'active' || status === 'out_of_stock') return ['inactive'];
    return [];
  }
  // Activating a product with no stock is a no-op: the model flips it back to out_of_stock.
  return (['active', 'inactive', 'pending'] as const).filter(
    (target) => target !== status && !(target === 'active' && status === 'out_of_stock'),
  );
};

const getLabels = (target: TargetStatus, status: string) => {
  if (target === 'active') {
    return status === 'pending'
      ? { action: 'Approve', done: 'Product approved' }
      : { action: 'Activate', done: 'Product activated' };
  }
  if (target === 'inactive') return { action: 'Deactivate', done: 'Product deactivated' };
  return { action: 'Move to pending', done: 'Product moved to pending' };
};

export const ProductStatusActions = ({
  productId,
  productName,
  status,
  variant = 'detail',
}: ProductStatusActionsProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [confirmTarget, setConfirmTarget] = useState<TargetStatus | null>(null);
  const [runningTarget, setRunningTarget] = useState<TargetStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const targets = getTargets(status, variant);
  if (targets.length === 0) return null;

  const run = (target: TargetStatus) => {
    setError(null);
    setRunningTarget(target);
    startTransition(async () => {
      try {
        await apiClient(`/api/v1/admin/products/${productId}/status`, {
          method: 'PUT',
          body: JSON.stringify({ status: target }),
        });
        notify({ type: 'success', title: getLabels(target, status).done });
        setConfirmTarget(null);
        router.refresh();
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : 'Request failed';
        if (target === 'active') {
          notify({ type: 'error', title: "Couldn't update product", description: message });
        } else {
          setError(message);
        }
      } finally {
        setRunningTarget(null);
      }
    });
  };

  return (
    <>
      {targets.map((target) => {
        const { action } = getLabels(target, status);
        // Making a product visible is safe to do in one click; hiding it asks first.
        const needsConfirm = target !== 'active';
        return (
          <button
            key={target}
            type="button"
            className={target === 'active' && variant === 'detail' ? 'btn-primary' : 'btn-ghost'}
            disabled={isPending}
            aria-busy={runningTarget === target}
            onClick={() => {
              if (!needsConfirm) {
                run(target);
                return;
              }
              setError(null);
              setConfirmTarget(target);
            }}
          >
            {runningTarget === target && !needsConfirm ? 'Working…' : action}
          </button>
        );
      })}

      <ConfirmModal
        open={confirmTarget !== null}
        title={`${confirmTarget ? getLabels(confirmTarget, status).action : ''} ${productName}?`}
        description="Buyers won't see it until it is active again."
        confirmLabel={confirmTarget ? getLabels(confirmTarget, status).action : 'Confirm'}
        tone="reject"
        loading={isPending}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => {
          if (confirmTarget) run(confirmTarget);
        }}
      >
        {error ? (
          <p role="alert" className="alert-error">
            {error}
          </p>
        ) : null}
      </ConfirmModal>
    </>
  );
};
