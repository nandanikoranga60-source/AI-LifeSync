import { useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarRange } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { simulate, idealizeInput } from './model';
import type { WellnessAgeInput } from './types';

const MILESTONES = [
  { label: 'Now', frac: 0 },
  { label: '30 days', frac: 0.2 },
  { label: '90 days', frac: 0.45 },
  { label: '6 months', frac: 0.75 },
  { label: '1 year', frac: 1 },
];

export function HealthTimeline({ input }: { input: WellnessAgeInput }) {
  const base = simulate(input).wellnessAge;
  const ideal = simulate(idealizeInput(input)).wellnessAge;
  const gap = base - ideal; // years improvable

  const points = MILESTONES.map((m) => ({
    label: m.label,
    age: Math.round(base - gap * m.frac),
  }));

  const [selected, setSelected] = useState(points.length - 1);
  const sel = points[selected]!;
  const selDiff = base - sel.age;

  return (
    <Card>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <CalendarRange className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-semibold text-ink-900 dark:text-white">Your health timeline</h3>
          <p className="text-sm text-ink-500 dark:text-ink-400">
            Where your wellness age could go if you follow the recommendations.
          </p>
        </div>
      </div>

      {gap <= 0 ? (
        <p className="mt-5 rounded-xl bg-success/10 px-4 py-3 text-sm text-success">
          You’re already close to your best-case wellness age — maintain your routine and re-check monthly.
        </p>
      ) : (
        <>
          <div className="mt-5 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="tl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'currentColor' }} className="text-ink-400" />
                <YAxis domain={[ideal - 1, base + 1]} hide />
                <Tooltip
                  cursor={{ stroke: '#14b8a6', strokeDasharray: 4 }}
                  formatter={(v: number) => [`${v} years`, 'Wellness age']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 }}
                />
                <Area type="monotone" dataKey="age" stroke="#14b8a6" strokeWidth={2.5} fill="url(#tl)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Interactive milestone nodes */}
          <div className="mt-4 grid grid-cols-5 gap-2">
            {points.map((p, i) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setSelected(i)}
                className={cn(
                  'rounded-xl border px-2 py-2 text-center transition-all',
                  i === selected
                    ? 'border-brand-500 bg-brand-50 dark:border-brand-400/60 dark:bg-brand-900/30'
                    : 'border-ink-200 hover:border-ink-300 dark:border-ink-700 dark:hover:border-ink-600',
                )}
              >
                <span className="block text-[11px] font-medium text-ink-500 dark:text-ink-400">{p.label}</span>
                <span className="block text-lg font-bold text-ink-900 dark:text-white">{p.age}</span>
              </button>
            ))}
          </div>

          <p className="mt-4 text-sm text-ink-600 dark:text-ink-300">
            By <span className="font-semibold text-ink-900 dark:text-white">{sel.label.toLowerCase()}</span>, your
            wellness age could reach{' '}
            <span className="font-semibold text-brand-700 dark:text-brand-300">{sel.age}</span>
            {selDiff > 0 ? (
              <> — that’s <span className="font-semibold text-success">{selDiff} year{selDiff === 1 ? '' : 's'} younger</span> than today.</>
            ) : (
              <> — your starting point.</>
            )}
          </p>
        </>
      )}
    </Card>
  );
}
