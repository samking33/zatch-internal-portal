'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { formatCurrency, pickFirstValue } from '../../lib/admin-api';
import { apiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';
import { parseRupees } from './filters';

type UpdateShippingActionProps = {
  orderId: string;
  orderNumber: string;
  currentShippingPrice: number;
};

export const UpdateShippingAction = ({ orderId, orderNumber, currentShippingPrice }: UpdateShippingActionProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const openModal = () => {
    setPrice(String(currentShippingPrice));
    setReason('');
    setError(null);
    setOpen(true);
  };

  const submit = () => {
    const shippingPrice = parseRupees(price);
    if (shippingPrice === null) {
      setError('Shipping price must be 0 or more.');
      return;
    }
    if (!reason.trim()) {
      setError('Reason is required.');
      return;
    }
    setError(null);

    startTransition(async () => {
      try {
        const response = await apiClient(`/api/v1/admin/shipping/orders/${orderId}`, {
          method: 'PUT',
          body: JSON.stringify({ shippingPrice, reason: reason.trim() }),
        });
        const newTotal = pickFirstValue(response.data, ['updatedPricing.total']);

        notify({
          type: 'success',
          title: 'Shipping updated',
          ...(typeof newTotal === 'number' ? { description: `New total ${formatCurrency(newTotal)}` } : {}),
        });
        setOpen(false);
        router.refresh();
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Couldn't update shipping.");
      }
    });
  };

  return (
    <>
      <button type="button" className="btn-ghost" onClick={openModal}>
        Edit shipping
      </button>

      <ConfirmModal
        open={open}
        title={`Edit shipping for ${orderNumber}`}
        confirmLabel="Save"
        loading={isPending}
        onCancel={() => setOpen(false)}
        onConfirm={submit}
      >
        <div>
          <label htmlFor="shipping-price" className="field-label">
            Shipping price (₹)
          </label>
          <input
            id="shipping-price"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className="input-base w-full"
            disabled={isPending}
          />
        </div>
        <div>
          <label htmlFor="shipping-reason" className="field-label">
            Reason
          </label>
          <textarea
            id="shipping-reason"
            required
            maxLength={200}
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="textarea-base w-full"
            disabled={isPending}
          />
        </div>
        {error ? (
          <p role="alert" className="alert-error">
            {error}
          </p>
        ) : null}
      </ConfirmModal>
    </>
  );
};
