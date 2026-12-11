import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible modal using the native <dialog> top-layer element.
 */
export default function Modal({ open, onClose, title, children, maxWidth = '640px' }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      style={{ width: `min(94vw, ${maxWidth})` }}
      onClose={() => onClose?.()}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
    >
      {open ? (
        <div className="bg-white text-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h1 id={titleId} className="text-lg font-semibold text-slate-900">
              {title}
            </h1>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="p-6">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
