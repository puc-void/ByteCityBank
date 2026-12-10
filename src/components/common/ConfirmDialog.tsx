import React, { useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { animateModalOpen } from '@/animations/drawerAnimations';
import { useGSAP } from '@/animations/gsapConfig';
import { useSessionStore } from '@/store/sessionStore';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  variant?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  variant = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const settings = useSessionStore((s) => s.settings);

  useGSAP(
    () => {
      if (open && modalRef.current) {
        animateModalOpen(modalRef.current, {
          reducedMotion: settings.reducedMotion,
          animationsEnabled: settings.animationsEnabled,
        });
      }
    },
    { dependencies: [open] },
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/75" onClick={onCancel} aria-hidden="true" />
      <div
        ref={modalRef}
        className="relative z-10 w-full max-w-md rounded-xl border border-[#3D3446] bg-[#292330] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                variant === 'danger'
                  ? 'border-[#EF6475]/40 bg-[#EF6475]/15 text-[#EF6475]'
                  : 'border-[#55DDE0]/40 bg-[#55DDE0]/15 text-[#55DDE0]'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-[#F8F2EE]">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="rounded p-1 text-[#887D8A] hover:bg-[#302A36] hover:text-[#F8F2EE]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#B9AAB5]">{description}</p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg border border-[#3D3446] bg-[#302A36] px-3.5 py-2 text-xs font-medium text-[#F8F2EE] hover:border-[#FF6B9D]/50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-[#EF6475] text-[#17151E] hover:bg-[#ff7888]'
                : 'bg-[#55DDE0] text-[#17151E] hover:bg-[#6fe5e8]'
            }`}
          >
            {busy ? 'Submitting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
