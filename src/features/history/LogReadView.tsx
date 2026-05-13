import type { DailyLog } from '@/data/types';

const SUGAR_LABEL: Record<string, string> = { none: 'None', some: 'Some', a_lot: 'A lot' };
const EX_LABEL: Record<string, string> = { none: 'None', low: 'Low impact', high: 'High intensity' };

export function LogReadView({ log }: { log: DailyLog }) {
  const { levers: L, responses: R } = log;
  return (
    <div className="space-y-5 text-sm">
      <Section title="Levers">
        <Row label="Sugar" value={SUGAR_LABEL[L.sugar]} />
        <Row label="Caffeine" value={`${L.caffeineCups} ${L.caffeineCups === 1 ? 'cup' : 'cups'}`} />
        <Row label="Stress" value={`${L.stress}/10`} />
        <Row label="Sleep" value={`${L.sleepHours}h (quality ${L.sleepQuality}/5)`} />
        <Row label="Exercise" value={EX_LABEL[L.exercise]} />
        {L.supplements.length > 0 && (
          <Row label="Supplements" value={L.supplements.join(', ')} />
        )}
      </Section>
      <Section title="Responses">
        <Row label="Mood" value={`${R.mood}/5`} />
        <Row label="Energy" value={`${R.energy}/10`} />
        <Row label="Brain fog" value={`${R.brainFog}/5`} />
        <Row label="Cravings" value={`${R.cravings}/5`} />
        <Row label="Skin" value={`${R.skin}/5`} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-mauve-700">
        {title}
      </h3>
      <dl className="space-y-1.5 rounded-xl bg-slate-50 px-3 py-2 dark:bg-mauve-200/5">
        {children}
      </dl>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-500 dark:text-mauve-700">{label}</dt>
      <dd className="font-medium text-right">{value}</dd>
    </div>
  );
}
