'use client';

import { type FormEvent, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { apiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

type OrderNoteFormProps = {
  orderId: string;
  note: string;
};

// The backend replaces the whole note (it also holds shipping-change lines), so the
// textarea starts with the current note and the admin edits it in place.
export const OrderNoteForm = ({ orderId, note }: OrderNoteFormProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [isPending, startTransition] = useTransition();
  const [value, setValue] = useState(note);
  const [error, setError] = useState<string | null>(null);

  const unchanged = value.trim() === note.trim();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value.trim()) {
      setError('Note is required.');
      return;
    }
    setError(null);

    startTransition(async () => {
      try {
        await apiClient(`/api/v1/admin/orders/${orderId}/note`, {
          method: 'PUT',
          body: JSON.stringify({ note: value.trim() }),
        });
        notify({ type: 'success', title: 'Note saved' });
        router.refresh();
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Couldn't save note.");
      }
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label htmlFor="order-note" className="sr-only">
          Admin note
        </label>
        <textarea
          id="order-note"
          rows={4}
          // Shipping edits append to the note, so leave room above whatever is already there.
          maxLength={Math.max(2000, note.length + 1000)}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="textarea-base w-full"
          disabled={isPending}
        />
      </div>
      {error ? (
        <p role="alert" className="alert-error">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn-primary" disabled={isPending || unchanged} aria-busy={isPending}>
        {isPending ? 'Saving…' : 'Save note'}
      </button>
    </form>
  );
};
