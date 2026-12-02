'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { pickFirstValue } from '../../lib/admin-api';
import { productApiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Request failed');

export const TopPickToggle = ({ productId, isTopPick }: { productId: string; isTopPick: boolean }) => {
  const router = useRouter();
  const { notify } = useSession();
  const [isPending, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      try {
        // Must be a JSON boolean: upstream treats anything but `true` as "remove".
        await productApiClient(`/api/v1/product/${productId}/set-top-pick`, {
          method: 'POST',
          body: JSON.stringify({ isTopPick: !isTopPick }),
        });
        notify({ type: 'success', title: isTopPick ? 'Removed from top picks' : 'Added to top picks' });
        router.refresh();
      } catch (error) {
        notify({ type: 'error', title: "Couldn't update top pick", description: getErrorMessage(error) });
      }
    });

  return (
    <button type="button" className="btn-ghost" onClick={toggle} disabled={isPending} aria-busy={isPending}>
      {isPending ? 'Working…' : isTopPick ? 'Remove top pick' : 'Make top pick'}
    </button>
  );
};

export const ClearExpiredTopPicksButton = () => {
  const router = useRouter();
  const { notify } = useSession();
  const [isPending, startTransition] = useTransition();

  const clear = () =>
    startTransition(async () => {
      try {
        const { data } = await productApiClient('/api/v1/product/clear-expired-top-picks', { method: 'POST' });
        const modified = pickFirstValue(data, ['modifiedCount']);
        const count = typeof modified === 'number' ? modified : 0;
        notify({
          type: 'success',
          title: count === 0 ? 'No expired top picks' : `Cleared ${count} expired top ${count === 1 ? 'pick' : 'picks'}`,
        });
        router.refresh();
      } catch (error) {
        notify({ type: 'error', title: "Couldn't clear top picks", description: getErrorMessage(error) });
      }
    });

  return (
    <button type="button" className="btn-ghost" onClick={clear} disabled={isPending} aria-busy={isPending}>
      {isPending ? 'Working…' : 'Clear expired top picks'}
    </button>
  );
};
