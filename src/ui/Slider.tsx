import * as RSlider from '@radix-ui/react-slider';
import { cn } from '@/lib/cn';

interface Props {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  'aria-label'?: string;
}

export function Slider({
  value,
  onChange,
  min = 1,
  max = 10,
  step = 1,
  className,
  'aria-label': ariaLabel = 'value',
}: Props) {
  return (
    <RSlider.Root
      className={cn('relative flex h-6 w-full touch-none items-center', className)}
      value={[value]}
      onValueChange={([v]) => onChange(v)}
      min={min}
      max={max}
      step={step}
    >
      <RSlider.Track className="relative h-2 grow rounded-full bg-surface-muted">
        <RSlider.Range className="absolute h-full rounded-full bg-gradient-to-r from-primary to-accent" />
      </RSlider.Track>
      <RSlider.Thumb
        className="block h-6 w-6 rounded-full border-2 border-primary bg-surface shadow-md shadow-primary/30 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        aria-label={ariaLabel}
      />
    </RSlider.Root>
  );
}
