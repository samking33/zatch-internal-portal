'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { apiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

// datetime-local value for "now" in the browser's local time, used as the picker minimum.
const localNow = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export const SpecialHourToggle = ({ live }: { live: boolean }) => {
  const router = useRouter();
  const { notify } = useSession();
  const [open, setOpen] = useState(false);
  const [endAt, setEndAt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const close = () => {
    setOpen(false);
    setError(null);
    setEndAt('');
  };

  const submit = () => {
    const body: { enabled: boolean; endAt?: string } = { enabled: !live };

    if (!live && endAt) {
      const end = new Date(endAt);
      if (Number.isNaN(end.getTime()) || end <= new Date()) {
        setError('End time must be in the future.');
        return;
      }
      body.endAt = end.toISOString();
    }

    setError(null);
    startTransition(async () => {
      try {
        await apiClient('/api/v1/admin/special-hour/toggle', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        notify({ type: 'success', title: live ? 'Zatch Hours turned off' : 'Zatch Hours turned on' });
        close();
        router.refresh();
      } catch (requestError) {
        setError(
          requestError instanceof Error && requestError.message
            ? requestError.message
            : "Couldn't update Zatch Hours.",
        );
      }
    });
  };

  return (
    <>
      <button
        type="button"
        className={live ? 'btn-danger' : 'btn-primary'}
        onClick={() => setOpen(true)}
      >
        {live ? 'Turn off' : 'Turn on'}
      </button>

      <ConfirmModal
        open={open}
        title={live ? 'Turn off Zatch Hours?' : 'Turn on Zatch Hours?'}
        description={live ? 'Prices go back to normal.' : 'Prices change for these sellers right away.'}
        confirmLabel={live ? 'Turn off' : 'Turn on'}
        tone={live ? 'reject' : 'default'}
        loading={pending}
        onCancel={close}
        onConfirm={submit}
      >
        {!live ? (
          <div>
            <label htmlFor="zatch-hours-end" className="field-label">
              Ends (optional)
            </label>
            <input
              id="zatch-hours-end"
              type="datetime-local"
              min={localNow()}
              value={endAt}
              onChange={(event) => setEndAt(event.target.value)}
              className="input-base w-full"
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
