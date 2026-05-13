import { useEffect } from 'react';
import {
  useForm,
  useFormContext,
  Controller,
  FormProvider,
  type FieldPath,
} from 'react-hook-form';
import { toast } from 'sonner';
import { Card, FieldLabel } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Slider } from '@/ui/Slider';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { emptyLevers, emptyResponses, type Levers, type Responses } from '@/data/types';
import { todayKey } from '@/lib/date';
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
  const date = todayKey();
  const methods = useForm<FormValues>({ defaultValues });
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = methods;

  useEffect(() => {
    dailyLogRepo.get(date).then((existing) => {
      if (existing) reset({ levers: existing.levers, responses: existing.responses });
    });
  }, [date, reset]);

  const onSubmit = handleSubmit(async (values) => {
    await dailyLogRepo.upsert(date, values.levers, values.responses);
    toast.success('Logged for today');
    reset(values);
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={onSubmit} className="space-y-6 pb-8">
        <header className="flex items-baseline justify-between">
          <h1 className="text-2xl font-semibold">Today</h1>
          <time className="text-sm text-slate-500">{date}</time>
        </header>

        <Card>
          <h2 className="text-base font-semibold mb-4">Levers</h2>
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
          <h2 className="text-base font-semibold mb-4">Responses</h2>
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
