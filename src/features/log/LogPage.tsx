import { useEffect, useRef } from 'react';
import {
  useForm,
  useFormContext,
  Controller,
  FormProvider,
  type FieldPath,
} from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { format, isValid, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { Card, FieldLabel } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Slider } from '@/ui/Slider';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { emptyLevers, emptyResponses, type Levers, type Responses } from '@/data/types';
import { todayKey } from '@/lib/date';
import { useLiveQuery } from 'dexie-react-hooks';
import { subDays } from 'date-fns';
import { currentStreak } from '@/lib/streak';
import { toKey } from '@/lib/date';
import { InstallCard } from '@/features/install/InstallCard';
import { SupplementsField } from './SupplementsField';

interface FormValues {
  levers: Levers;
  responses: Responses;
}

const defaultValues: FormValues = {
  levers: emptyLevers(),
  responses: emptyResponses(),
};

export function LogPage() {
  const { date: dateParam } = useParams();
  const nav = useNavigate();
  const today = todayKey();
  const date = dateParam ?? today;
  const isEditingPast = date !== today;

  const streak = useLiveQuery(async () => {
    const from = toKey(subDays(new Date(), 90));
    const logs = await dailyLogRepo.getInRange(from, today);
    return currentStreak(logs);
  }, [today]) ?? 0;

  useEffect(() => {
    if (dateParam && (!isValid(parseISO(dateParam)) || dateParam > today)) {
      nav('/', { replace: true });
    }
  }, [dateParam, today, nav]);

  const methods = useForm<FormValues>({ defaultValues });
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = methods;

  const loadedDate = useRef(date);
  useEffect(() => {
    dailyLogRepo.get(date).then((existing) => {
      if (existing) {
        reset({ levers: existing.levers, responses: existing.responses });
      } else if (loadedDate.current !== date) {
        // Navigated to a different date with no log — clear stale form values.
        reset(defaultValues);
      }
      loadedDate.current = date;
    });
  }, [date, reset]);

  const onSubmit = handleSubmit(async (values) => {
    await dailyLogRepo.upsert(date, values.levers, values.responses);
    toast.success(isEditingPast ? 'Updated' : 'Logged for today');
    reset(values);
    if (isEditingPast) nav('/history');
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={onSubmit} className="space-y-6 pb-8">
        {!isEditingPast && <InstallCard dismissible />}
        <header className="flex items-end justify-between">
          <div>
            {isEditingPast && (
              <button
                type="button"
                onClick={() => nav('/history')}
                className="mb-1 text-xs font-medium text-text-muted hover:text-primary"
              >
                ← Back to history
              </button>
            )}
            <h1 className="text-[28px] font-bold tracking-tight text-text">
              {isEditingPast ? format(parseISO(date), 'EEE, MMM d') : 'Today'}
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              {isEditingPast ? 'Editing past entry' : "Capture how you're feeling."}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <time className="text-[11px] uppercase tracking-widest text-text-muted">
              {date}
            </time>
            {!isEditingPast && streak > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-highlight-soft px-2 py-0.5 text-[11px] font-semibold text-text"
                aria-label={`${streak} day streak`}
              >
                🔥 {streak} day{streak === 1 ? '' : 's'}
              </span>
            )}
          </div>
        </header>

        <Card>
          <h2 className="text-base font-semibold mb-4 text-text">Levers</h2>
          <div className="space-y-5">
            <Controller
              control={control}
              name="levers.stress"
              render={({ field }) => (
                <div>
                  <FieldLabel>Stress ({field.value}/10)</FieldLabel>
                  <Slider
                    value={field.value}
                    onChange={field.onChange}
                    min={1}
                    max={10}
                    aria-label="Stress"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.sleepHours"
              render={({ field }) => (
                <div>
                  <FieldLabel>Sleep ({field.value}h)</FieldLabel>
                  <Slider
                    value={field.value}
                    onChange={field.onChange}
                    min={0}
                    max={12}
                    step={0.5}
                    aria-label="Sleep hours"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.sleepQuality"
              render={({ field }) => (
                <div>
                  <FieldLabel>Sleep quality</FieldLabel>
                  <SegmentedControl
                    value={field.value}
                    onChange={field.onChange}
                    options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))}
                    className="w-full"
                    aria-label="Sleep quality"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.sugar"
              render={({ field }) => (
                <div>
                  <FieldLabel>Sugar intake</FieldLabel>
                  <SegmentedControl
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: 'none', label: 'None' },
                      { value: 'some', label: 'Some' },
                      { value: 'a_lot', label: 'A lot' },
                    ]}
                    className="w-full"
                    aria-label="Sugar intake"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.caffeineCups"
              render={({ field }) => (
                <div>
                  <FieldLabel>
                    Caffeine ({field.value} {field.value === 1 ? 'cup' : 'cups'})
                  </FieldLabel>
                  <Slider
                    value={field.value}
                    onChange={field.onChange}
                    min={0}
                    max={6}
                    step={1}
                    aria-label="Caffeine cups"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.exercise"
              render={({ field }) => (
                <div>
                  <FieldLabel>Exercise</FieldLabel>
                  <SegmentedControl
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: 'none', label: 'None' },
                      { value: 'low', label: 'Low impact' },
                      { value: 'high', label: 'High intensity' },
                    ]}
                    className="w-full"
                    aria-label="Exercise"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.supplements"
              render={({ field }) => (
                <div>
                  <FieldLabel>Supplements / Meds</FieldLabel>
                  <SupplementsField value={field.value} onChange={field.onChange} />
                </div>
              )}
            />
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold mb-4 text-text">Responses</h2>
          <div className="space-y-5">
            <ResponseRow name="responses.mood" label="Mood" max={5} />
            <ResponseRow name="responses.energy" label="Energy" max={10} />
            <ResponseRow name="responses.brainFog" label="Brain fog" max={5} />
            <ResponseRow name="responses.cravings" label="Cravings" max={5} />
            <ResponseRow name="responses.skin" label="Skin clarity" max={5} />
          </div>
        </Card>

        <Button type="submit" disabled={!isDirty || isSubmitting} className="w-full">
          {isSubmitting ? 'Saving…' : 'Save today'}
        </Button>
      </form>
    </FormProvider>
  );
}

interface ResponseRowProps {
  name: FieldPath<FormValues> & `responses.${keyof Responses}`;
  label: string;
  max: number;
}

function ResponseRow({ name, label, max }: ResponseRowProps) {
  const { control } = useFormContext<FormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => {
        const value = field.value as number;
        return (
          <div>
            <FieldLabel>
              {label} ({value}/{max})
            </FieldLabel>
            <Slider
              value={value}
              onChange={field.onChange}
              min={1}
              max={max}
              aria-label={label}
            />
          </div>
        );
      }}
    />
  );
}
