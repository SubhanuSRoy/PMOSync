import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/Button';
import type { DailyLog } from '@/data/types';
import { LogReadView } from './LogReadView';

interface Props {
  date: Date | undefined;
  log: DailyLog | undefined;
  onClose: () => void;
}

export function DayDetailSheet({ date, log, onClose }: Props) {
  const nav = useNavigate();
  if (!date) return null;

  const dateKey = format(date, 'yyyy-MM-dd');
  const title = format(date, 'EEEE, MMM d');

  return (
    <Sheet
      open={!!date}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title={title}
      footer={
        <Button
          variant={log ? 'primary' : 'accent'}
          className="w-full"
          onClick={() => nav(`/log/${dateKey}`)}
        >
          {log ? 'Edit this day' : 'Add an entry'}
        </Button>
      }
    >
      {log ? (
        <LogReadView log={log} />
      ) : (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <div className="h-12 w-12 rounded-full bg-surface-muted ring-1 ring-border" />
          <p className="text-sm text-text-muted">No entry for this day.</p>
          <p className="text-xs text-text-muted/80">Tap below to add one.</p>
        </div>
      )}
    </Sheet>
  );
}
