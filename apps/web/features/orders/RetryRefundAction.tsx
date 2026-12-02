'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { formatCurrency } from '../../lib/admin-api';
import { ordersApiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

type RetryRefundActionProps = {
  orderId: string;
  orderNumber: string;
  amount: number;
};

export const RetryRefundAction = ({ orderId, orderNumber, amount }: RetryRefundActionProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    startTransition(async () => {
      try {
        await ordersApiClient(`/api/v1/orders/orders/${orderId}/refund/retry`, { method: 'POST' });
        notify({ type: 'success', title: 'Refund started' });
        setOpen(false);
        router.refresh();
      } catch {
        // Upstream answers 400 with no message and may have moved the refund to failed or needs review.
        setError("Refund couldn't be retried.");
        router.refresh();
      }
    });
  };

  return (
    <>
      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Retry refund
      </button>

      <ConfirmModal
        open={open}
        title={`Retry refund for ${orderNumber}?`}
        description={`${formatCurrency(amount)} goes back to the buyer's original payment method.`}
        confirmLabel="Retry refund"
        loading={isPending}
        onCancel={() => setOpen(false)}
        onConfirm={submit}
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
