'use client';

import type { FormEvent, ReactNode } from 'react';
import { useEffect, useId, useRef } from 'react';

type ConfirmModalProps = {
  open: boolean;
  title: string;
  /** One short sentence, only when the title is not enough. */
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Form fields. Native validation (required, min, pattern) runs before onConfirm. */
  children?: ReactNode;
  loading?: boolean;
  tone?: 'approve' | 'reject' | 'default';
};

// ponytail: native <dialog> + showModal() gives the focus trap, inert background,
// Esc handling and focus return without custom code.
export const ConfirmModal = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  children,
  loading = false,
  tone = 'default',
}: ConfirmModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!loading) onConfirm();
  };

  const confirmClass = tone === 'approve' ? 'btn-success' : tone === 'reject' ? 'btn-danger' : 'btn-primary';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (!loading) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-border bg-card p-0 text-primary shadow-xl backdrop:bg-black/50"
    >
      {open ? (
        <form className="p-5" onSubmit={handleSubmit}>
          <h2 id={titleId} className="section-title">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="mt-1 text-sm text-secondary">
              {description}
            </p>
          ) : null}
          {children ? <div className="mt-4 space-y-3">{children}</div> : null}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </button>
            <button type="submit" className={confirmClass} disabled={loading} aria-busy={loading}>
              {loading ? 'Working…' : confirmLabel}
            </button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
};
