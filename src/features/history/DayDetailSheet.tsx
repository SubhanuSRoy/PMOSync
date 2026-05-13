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
        <Button className="w-full" onClick={() => nav(`/log/${dateKey}`)}>
          {log ? 'Edit this day' : 'Add an entry'}
        </Button>
      }
    >
      {log ? (
        <LogReadView log={log} />
      ) : (
        <p className="py-6 text-center text-sm text-slate-500">No entry for this day.</p>
      )}
    </Sheet>
  );
}
