import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Sheet({ open, onOpenChange, title, children, footer }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            'fixed inset-0 z-40 bg-vivid-royal-100/60 backdrop-blur-md',
            'data-[state=open]:animate-in data-[state=open]:fade-in',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out',
          )}
        />
        <Dialog.Content
          className={cn(
            'fixed bottom-0 inset-x-0 z-50 mx-auto max-w-md',
            'rounded-t-3xl border-t border-border bg-surface text-text',
            'shadow-[0_-24px_60px_-20px_rgba(58,12,163,0.35)]',
            'data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom',
            'data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom',
          )}
        >
          <div
            className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-border-strong"
            aria-hidden
          />
          <div className="flex items-center justify-between px-5 pt-3 pb-4">
            <Dialog.Title className="text-base font-semibold text-text">
              {title}
            </Dialog.Title>
            <Dialog.Close
              className="rounded-full p-1.5 text-text-muted transition hover:bg-surface-muted hover:text-text"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Day detail</Dialog.Description>
          <div className="px-5 pb-4 max-h-[60vh] overflow-y-auto">{children}</div>
          {footer && <div className="border-t border-border p-4">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
