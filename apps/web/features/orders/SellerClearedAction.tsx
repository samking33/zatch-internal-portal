'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { ordersApiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

type SellerClearedActionProps = {
  sellerId: string;
  sellerName: string;
  isCleared: boolean;
  layout?: 'inline' | 'compact';
};

export const SellerClearedAction = ({
  sellerId,
  sellerName,
  isCleared,
  layout = 'inline',
}: SellerClearedActionProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const nextCleared = !isCleared;

  const open_ = () => {
    setError(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setError(null);
  };

  const handleConfirm = () => {
    setError(null);

    startTransition(async () => {
      try {
        await ordersApiClient(`/api/v1/orders/admin/seller/${sellerId}/cleared-status`, {
          method: 'PUT',
          body: JSON.stringify({ isCleared: nextCleared }),
        });

        notify({
          type: 'success',
          title: nextCleared ? 'Orders marked as cleared' : 'Cleared status removed',
          description: `${sellerName} orders updated successfully.`,
        });
        close();
        router.refresh();
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : 'Update failed';
        setError(message);
        notify({
          type: 'error',
          title: 'Update failed',
          description: message,
        });
      }
    });
  };

  const buttonClass =
    layout === 'compact'
      ? nextCleared
        ? 'btn-success text-xs'
        : 'btn-ghost text-xs'
      : nextCleared
        ? 'btn-success'
        : 'btn-ghost';

  return (
    <>
      <button type="button" className={buttonClass} onClick={open_}>
        {isCleared ? 'Unmark cleared' : 'Mark cleared'}
      </button>

      <ConfirmModal
        open={open}
        title={
          nextCleared
            ? `Mark ${sellerName} orders as cleared?`
            : `Remove cleared status for ${sellerName}?`
        }
        description={
          nextCleared
            ? 'This will mark all orders for this seller as financially cleared. The status can be reversed at any time.'
            : "This will remove the cleared flag from this seller's orders and return them to uncleared state."
        }
        confirmLabel={nextCleared ? 'Mark as cleared' : 'Remove cleared'}
        onConfirm={handleConfirm}
        onCancel={close}
        loading={isPending}
        tone={nextCleared ? 'approve' : 'reject'}
      >
        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      </ConfirmModal>
    </>
  );
};
