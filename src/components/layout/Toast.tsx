import { useEffect, useRef } from 'react';

export function Toast({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => onDismissRef.current(), 4200);
    return () => window.clearTimeout(timer);
  }, [message]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-3"
    >
      {message ? (
        <div className="pointer-events-auto max-w-[92vw] rounded-xl bg-teal-dark px-4 py-2.5 text-sm text-white shadow-lg">
          {message}
        </div>
      ) : null}
    </div>
  );
}
