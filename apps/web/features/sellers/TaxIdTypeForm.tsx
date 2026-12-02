'use client';

import { type FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

import { apiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';

const TAX_ID_TYPES = [
  { value: 'gst', label: 'GST' },
  { value: 'enrollment', label: 'Enrollment ID' },
  { value: 'other', label: 'Other' },
] as const;

type TaxIdTypeFormProps = {
  sellerId: string;
  value: string;
};

export const TaxIdTypeForm = ({ sellerId, value }: TaxIdTypeFormProps) => {
  const router = useRouter();
  const { notify } = useSession();
  // Upstream schema default is 'other'.
  const saved = value || 'other';
  const [taxIdType, setTaxIdType] = useState(saved);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || !TAX_ID_TYPES.some((type) => type.value === taxIdType)) return;

    setPending(true);
    setError(null);
    try {
      await apiClient(`/api/v1/admin/sellers/${sellerId}/tax-id-type`, {
        method: 'PUT',
        body: JSON.stringify({ taxIdType }),
      });
      notify({ type: 'success', title: 'Tax ID type saved' });
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Something went wrong.');
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <label htmlFor="tax-id-type" className="field-label">
        Tax ID type
      </label>
      <div className="flex gap-2">
        <select
          id="tax-id-type"
          value={taxIdType}
          onChange={(event) => setTaxIdType(event.target.value)}
          className="select-base"
        >
          {TAX_ID_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-ghost" disabled={pending || taxIdType === saved}>
          {pending ? 'Saving…' : 'Save'}
        </button>
      </div>
      {error ? (
        <p role="alert" className="alert-error mt-2">
          {error}
        </p>
      ) : null}
    </form>
  );
};
