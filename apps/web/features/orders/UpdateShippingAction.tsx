'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { shippingApiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

type UpdateShippingActionProps = {
  orderId: string;
  currentShippingPrice: number;
};

export const UpdateShippingAction = ({ orderId, currentShippingPrice }: UpdateShippingActionProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [isPending, startTransition] = useTransition();
  const [price, setPrice] = useState(String(currentShippingPrice));
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = Number(price);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError('Enter a valid shipping price (0 or greater).');
      return;
    }

    startTransition(async () => {
      try {
        await shippingApiClient(`/api/v1/shipping/orders/${orderId}`, {
          method: 'PUT',
          body: JSON.stringify({
            shippingPrice: parsed,
            ...(reason.trim() ? { reason: reason.trim() } : {}),
          }),
        });

        notify({
          type: 'success',
          title: 'Shipping updated',
          description: `Shipping price updated to ₹${parsed}.`,
        });

        setReason('');
        router.refresh();
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : 'Update failed';
        setError(message);
        notify({ type: 'error', title: 'Update failed', description: message });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
      <div>
        <label htmlFor="shippingPrice" className="label-meta">
          Shipping price (₹)
        </label>
        <input
          id="shippingPrice"
          type="number"
          min="0"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="mt-2 w-full rounded-lg border border-border bg-[color:var(--surface-secondary)] px-3 py-2 text-sm text-primary outline-none focus:border-[color:var(--accent)] focus:ring-1 focus:ring-[color:var(--accent)]"
          placeholder="0.00"
          disabled={isPending}
        />
      </div>

      <div>
        <label htmlFor="shippingReason" className="label-meta">
          Reason <span className="text-secondary">(optional)</span>
        </label>
        <input
          id="shippingReason"
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-2 w-full rounded-lg border border-border bg-[color:var(--surface-secondary)] px-3 py-2 text-sm text-primary outline-none focus:border-[color:var(--accent)] focus:ring-1 focus:ring-[color:var(--accent)]"
          placeholder="e.g. Customer requested expedited shipping"
          disabled={isPending}
          maxLength={200}
        />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex items-center gap-3 pt-1">
        <button type="submit" className="btn-primary px-5" disabled={isPending}>
          {isPending ? 'Saving…' : 'Update shipping'}
        </button>
      </div>
    </form>
  );
};
