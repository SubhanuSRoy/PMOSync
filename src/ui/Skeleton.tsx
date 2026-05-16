import { cn } from '@/lib/cn';

/** A pulsing placeholder block. Compose several to mock a loading layout. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-surface-muted', className)}
      aria-hidden
    />
  );
}
