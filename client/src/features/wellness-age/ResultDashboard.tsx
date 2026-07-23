import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  TrendingDown,
  TrendingUp,
  Check,
  AlertTriangle,
  Sparkles,
  CalendarClock,
  Users,
  Gauge,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { cn } from '@/lib/cn';
import { buildRecommendations } from './recommendations';
import { deriveInsights, type Grade } from './profile';
import { HealthTimeline } from './HealthTimeline';
import { HabitSimulator } from './HabitSimulator';
import type { FactorContribution, WellnessAgeInput, WellnessAgeResult as Result } from './types';

const IMPACT_COLOR: Record<FactorContribution['impact'], string> = {
  protective: '#10b981',
  aging: '#ef4444',
  neutral: '#94a3b8',
};

const GRADE_STYLE: Record<Grade, string> = {
  'A+': 'bg-success/15 text-success',
  A: 'bg-success/15 text-success',
  B: 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300',
  C: 'bg-warning/15 text-warning',
  D: 'bg-danger/15 text-danger',
};

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

function StatTile({
  icon: Icon,
  label,
  value,
  sublabel,
}: {
  icon: typeof Gauge;
  label: string;
  value: ReactNode;
  sublabel?: string;
}) {
  return (
    <div className="rounded-2xl border border-ink-200/80 bg-white p-4 dark:border-white/[0.08] dark:bg-ink-900">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-xs font-medium text-ink-500 dark:text-ink-400">{label}</p>
      <p className="text-xl font-bold text-ink-900 dark:text-white">{value}</p>
      {sublabel ? <p className="text-[11px] text-ink-400">{sublabel}</p> : null}
    </div>
  );
}

export function ResultDashboard({ result, input }: { result: Result; input: WellnessAgeInput }) {
  const insights = deriveInsights(result);
  const recommendations = buildRecommendations(result);
  const younger = result.yearsDelta < 0;
  const chartData = result.factors.map((f) => ({ name: f.factor, value: f.deltaYears, impact: f.impact }));

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">
      {/* Hero */}
      <motion.div variants={item}>
        <Card glow className="overflow-hidden">
          <div className="grid gap-6 sm:grid-cols-[1.4fr_1fr] sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500 dark:text-ink-400">
                Predicted wellness age
              </p>
              <div className="mt-1 flex items-end gap-3">
                <span className="bg-gradient-to-r from-brand-600 to-secondary-500 bg-clip-text text-7xl font-bold leading-none text-transparent">
                  <AnimatedNumber value={result.wellnessAge} />
                </span>
                <span
                  className={cn(
                    'mb-1 inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold',
                    younger ? 'bg-success/15 text-success' : result.yearsDelta === 0 ? 'bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-300' : 'bg-danger/15 text-danger',
                  )}
                >
                  {result.yearsDelta === 0 ? null : younger ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                  {result.yearsDelta === 0
                    ? 'On track'
                    : `${Math.abs(result.yearsDelta)} year${Math.abs(result.yearsDelta) === 1 ? '' : 's'} ${younger ? 'younger' : 'older'}`}
                </span>
              </div>
              <p className="mt-3 max-w-md text-sm text-ink-600 dark:text-ink-300">{result.summary}</p>
            </div>

            <div className="flex flex-col items-center gap-2">
              <ProgressRing value={result.healthScore} size={132}>
                <div>
                  <p className="text-3xl font-bold text-ink-900 dark:text-white">
                    <AnimatedNumber value={result.healthScore} />
                  </p>
                  <p className="text-[11px] font-medium text-ink-500 dark:text-ink-400">/ 100</p>
                </div>
              </ProgressRing>
              <span className={cn('rounded-full px-3 py-1 text-sm font-bold', GRADE_STYLE[insights.grade])}>
                Grade {insights.grade}
              </span>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Stat tiles */}
      <motion.div variants={item} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon={CalendarClock} label="Chronological age" value={result.actualAge} sublabel="your real age" />
        <StatTile icon={Gauge} label="BMI" value={result.bmi} sublabel={result.bmiCategory} />
        <StatTile icon={Sparkles} label="Estimated life expectancy" value={`${insights.lifeExpectancy} years`} sublabel="rough estimate" />
        <StatTile icon={Users} label="Healthier than" value={`${insights.percentile}%`} sublabel="of peers (estimated)" />
      </motion.div>

      {/* Potential */}
      {insights.potentialYears > 0 ? (
        <motion.div variants={item}>
          <Card className="flex flex-col items-start justify-between gap-3 bg-brand-50/60 sm:flex-row sm:items-center dark:bg-brand-900/20">
            <div>
              <p className="font-semibold text-ink-900 dark:text-white">
                You could be up to {insights.potentialYears} year{insights.potentialYears === 1 ? '' : 's'} younger
              </p>
              <p className="text-sm text-ink-600 dark:text-ink-300">
                Addressing the factors below could bring your wellness age down to about{' '}
                <span className="font-semibold text-brand-700 dark:text-brand-300">{insights.potentialAge}</span>.
              </p>
            </div>
            <span className="rounded-2xl bg-white px-4 py-2 text-center shadow-sm dark:bg-ink-900">
              <span className="block text-2xl font-bold text-brand-600 dark:text-brand-400">{insights.potentialAge}</span>
              <span className="text-[11px] text-ink-500 dark:text-ink-400">best case</span>
            </span>
          </Card>
        </motion.div>
      ) : null}

      {/* Explainability — positive / negative */}
      <motion.div variants={item} className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-success/15 text-success">
              <Check className="h-4 w-4" />
            </span>
            <h3 className="font-semibold text-ink-900 dark:text-white">What’s helping you</h3>
          </div>
          <ul className="mt-4 space-y-3">
            {insights.positives.length ? (
              insights.positives.map((f) => (
                <li key={f.factor} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-ink-700 dark:text-ink-200">
                    {f.factor} <span className="text-ink-400">· {f.detail}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-success">
                    {f.deltaYears} {Math.abs(f.deltaYears) === 1 ? 'year' : 'years'}
                  </span>
                </li>
              ))
            ) : (
              <li className="text-sm text-ink-500 dark:text-ink-400">No strongly protective factors yet — the moves below will help.</li>
            )}
          </ul>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-danger/15 text-danger">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <h3 className="font-semibold text-ink-900 dark:text-white">What’s aging you</h3>
          </div>
          <ul className="mt-4 space-y-3">
            {insights.negatives.length ? (
              insights.negatives.map((f) => (
                <li key={f.factor} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-ink-700 dark:text-ink-200">
                    {f.factor} <span className="text-ink-400">· {f.detail}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-danger">
                    +{f.deltaYears} {f.deltaYears === 1 ? 'year' : 'years'}
                  </span>
                </li>
              ))
            ) : (
              <li className="text-sm text-ink-500 dark:text-ink-400">Nothing significant is aging you — great work.</li>
            )}
          </ul>
        </Card>
      </motion.div>

      {/* Factor chart */}
      <motion.div variants={item}>
        <Card>
          <h3 className="text-lg font-semibold text-ink-900 dark:text-white">Impact of each factor</h3>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
            Years each factor adds (<span className="text-danger">red</span>) or removes (
            <span className="text-success">green</span>) from your actual age.
          </p>
          <div className="mt-4" style={{ height: chartData.length * 40 + 20 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false}
                  tick={{ fontSize: 12, fill: 'currentColor' }} className="text-ink-500 dark:text-ink-400" />
                <ReferenceLine x={0} stroke="currentColor" className="text-ink-300 dark:text-ink-700" />
                <Tooltip cursor={{ fill: 'transparent' }}
                  formatter={(value: number) => [`${value > 0 ? '+' : ''}${value} yrs`, 'Impact']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 }} />
                <Bar dataKey="value" radius={4} barSize={16}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={IMPACT_COLOR[entry.impact]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </motion.div>

      {/* Health timeline (Step 6) */}
      <motion.div variants={item}>
        <HealthTimeline input={input} />
      </motion.div>

      {/* Habit simulator (Step 7) */}
      <motion.div variants={item}>
        <HabitSimulator input={input} />
      </motion.div>

      {/* Recommendations */}
      <motion.div variants={item}>
        <Card>
          <h3 className="text-lg font-semibold text-ink-900 dark:text-white">Your top moves</h3>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
            Small, evidence-based changes that would lower your wellness age most.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {recommendations.map((rec) => (
              <div key={rec.factor} className="rounded-xl border border-ink-200/80 bg-ink-50/60 p-4 dark:border-white/[0.06] dark:bg-ink-950/40">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                  <rec.icon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-ink-900 dark:text-white">{rec.factor}</p>
                <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">{rec.action}</p>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      <motion.p variants={item} className="px-1 text-xs text-ink-500 dark:text-ink-400">
        {result.disclaimer} Life-expectancy and percentile figures are rough illustrative estimates.
      </motion.p>
    </motion.div>
  );
}
