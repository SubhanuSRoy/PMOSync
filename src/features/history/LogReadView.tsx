import type { DailyLog } from '@/data/types';
import { scoreFromLog } from '@/lib/wellbeing';

const SUGAR_LABEL: Record<string, string> = { none: 'None', some: 'Some', a_lot: 'A lot' };
const EX_LABEL: Record<string, string> = { none: 'None', low: 'Low impact', high: 'High intensity' };

export function LogReadView({ log }: { log: DailyLog }) {
  const { levers: L, responses: R } = log;
  const score = Math.round(scoreFromLog(log) * 100);

  return (
    <div className="space-y-5 text-sm">
      <ScoreBadge score={score} />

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

function ScoreBadge({ score }: { score: number }) {
  const tone =
    score >= 80
      ? 'from-majorelle-blue-500 to-vivid-royal-500 text-white'
      : score >= 60
        ? 'from-majorelle-blue-700 to-majorelle-blue-500 text-white'
        : score >= 40
          ? 'from-bright-amber-500 to-bright-amber-400 text-bright-amber-100'
          : 'from-dragonfruit-500 to-dragonfruit-400 text-white';

  return (
    <div
      className={`flex items-center justify-between rounded-xl bg-gradient-to-br px-4 py-3 shadow-sm ${tone}`}
    >
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-widest opacity-80">
          Well-being
        </div>
        <div className="text-2xl font-bold tabular-nums leading-none mt-1">{score}</div>
      </div>
      <div className="text-[11px] font-medium opacity-80">/ 100</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-text-muted">
        {title}
      </h3>
      <dl className="space-y-1.5 rounded-xl border border-border bg-surface-muted px-4 py-3">
        {children}
      </dl>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-text-muted">{label}</dt>
      <dd className="font-medium text-right text-text">{value}</dd>
    </div>
  );
}
