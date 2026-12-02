'use client';

type ToastItem = {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
};

const toneClasses: Record<ToastItem['type'], string> = {
  success: 'border-[color:var(--success-border)]',
  error: 'border-[color:var(--danger-border)] text-[color:var(--danger-text)]',
  info: 'border-border',
};

export const ToastViewport = ({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) => (
  <div
    role="status"
    aria-live="polite"
    className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
  >
    {toasts.map((toast) => (
      <button
        key={toast.id}
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label={`${toast.title}. Dismiss`}
        className={`pointer-events-auto w-full rounded-md border bg-card px-4 py-3 text-left text-primary shadow-lg ${toneClasses[toast.type]}`}
      >
        <div className="text-sm font-medium">{toast.title}</div>
        {toast.description ? <div className="mt-0.5 text-sm text-secondary">{toast.description}</div> : null}
      </button>
    ))}
  </div>
);
