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
};

export const SellerClearedAction = ({ sellerId, sellerName, isCleared }: SellerClearedActionProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const nextCleared = !isCleared;

  const submit = () => {
    setError(null);

    startTransition(async () => {
      try {
        await ordersApiClient(`/api/v1/orders/admin/seller/${sellerId}/cleared-status`, {
          method: 'PUT',
          body: JSON.stringify({ isCleared: nextCleared }),
        });

        notify({ type: 'success', title: nextCleared ? 'Seller marked cleared' : 'Seller marked not cleared' });
        setOpen(false);
        router.refresh();
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Couldn't update seller.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        className="btn-ghost"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {nextCleared ? 'Mark cleared' : 'Mark not cleared'}
      </button>

      <ConfirmModal
        open={open}
        title={nextCleared ? `Mark ${sellerName} cleared?` : `Mark ${sellerName} not cleared?`}
        {...(nextCleared ? { description: 'Covers all delivered orders of this seller.' } : {})}
        confirmLabel={nextCleared ? 'Mark cleared' : 'Mark not cleared'}
        tone={nextCleared ? 'approve' : 'default'}
        loading={isPending}
        onConfirm={submit}
        onCancel={() => setOpen(false)}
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
