'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { categoryApiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

export const DeleteCategoryButton = ({ categoryId, categoryName }: { categoryId: string; categoryName: string }) => {
  const router = useRouter();
  const { notify } = useSession();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      setError(null);
      try {
        await categoryApiClient(`/api/v1/category/${categoryId}`, { method: 'DELETE' });
        notify({ type: 'success', title: 'Category deleted' });
        setOpen(false);
        router.refresh();
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Request failed');
      }
    });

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
        Delete
      </button>
      <ConfirmModal
        open={open}
        title={`Delete ${categoryName}?`}
        description="Its subcategories are deleted too. Products in it are not moved."
        confirmLabel="Delete"
        tone="reject"
        loading={isPending}
        onCancel={() => setOpen(false)}
        onConfirm={remove}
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
