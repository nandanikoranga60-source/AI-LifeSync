import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Moon, Dumbbell, Droplets, Brain, Salad, RotateCcw, TrendingDown, TrendingUp, Wand2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { simulate, ACTIVITY_ORDER, DIET_ORDER } from './model';
import type { WellnessAgeInput } from './types';

function SliderRow({
  icon,
  label,
  display,
  min,
  max,
  step,
  value,
  onChange,
  editable = false,
  unit,
}: {
  icon: ReactNode;
  label: string;
  display: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  editable?: boolean;
  unit?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const fill = `linear-gradient(to right, #14b8a6 0%, #06b6d4 ${pct}%, rgba(148,163,184,0.3) ${pct}%, rgba(148,163,184,0.3) 100%)`;
  const clampSet = (v: number) => {
    if (!Number.isNaN(v)) onChange(Math.min(max, Math.max(min, v)));
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-medium text-ink-700 dark:text-ink-200">
          <span className="text-brand-600 dark:text-brand-400">{icon}</span>
          {label}
        </span>
        {editable ? (
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              value={value}
              onChange={(e) => clampSet(Number(e.target.value))}
              className="w-16 rounded-lg border border-ink-300 bg-white px-2 py-1 text-right text-sm font-semibold text-ink-900 focus:outline-none focus:ring-2 focus:ring-brand-500/40 dark:border-ink-700 dark:bg-ink-950 dark:text-ink-100"
            />
            {unit ? <span className="text-xs font-medium text-ink-400">{unit}</span> : null}
          </div>
        ) : (
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
            {display}
          </span>
        )}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range"
        style={{ background: fill }}
      />
    </div>
  );
}

const ACTIVITY_LABEL = ['Sedentary', 'Light', 'Moderate', 'Active', 'Athlete'];
const DIET_LABEL = ['Poor', 'Average', 'Good', 'Excellent'];
const stressLabel = (s: number) => (s <= 3 ? 'Low' : s <= 6 ? 'Moderate' : 'High');

export function HabitSimulator({ input }: { input: WellnessAgeInput }) {
  const baseAge = simulate(input).wellnessAge;

  const [sleep, setSleep] = useState(input.sleepHours);
  const [activityIdx, setActivityIdx] = useState(Math.max(0, ACTIVITY_ORDER.indexOf(input.activityLevel)));
  const [water, setWater] = useState(input.waterLiters);
  const [stress, setStress] = useState(input.stressLevel);
  const [dietIdx, setDietIdx] = useState(Math.max(0, DIET_ORDER.indexOf(input.dietQuality)));

  const sim = simulate({
    ...input,
    sleepHours: sleep,
    activityLevel: ACTIVITY_ORDER[activityIdx] ?? input.activityLevel,
    waterLiters: water,
    stressLevel: stress,
    dietQuality: DIET_ORDER[dietIdx] ?? input.dietQuality,
  });
  const delta = sim.wellnessAge - baseAge;

  const reset = () => {
    setSleep(input.sleepHours);
    setActivityIdx(Math.max(0, ACTIVITY_ORDER.indexOf(input.activityLevel)));
    setWater(input.waterLiters);
    setStress(input.stressLevel);
    setDietIdx(Math.max(0, DIET_ORDER.indexOf(input.dietQuality)));
  };

  return (
    <Card>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <Wand2 className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-semibold text-ink-900 dark:text-white">What-if simulator</h3>
          <p className="text-sm text-ink-500 dark:text-ink-400">Move the sliders to see your wellness age change live.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[1.3fr_1fr] md:items-center">
        <div className="space-y-5">
          <SliderRow icon={<Moon className="h-4 w-4" />} label="Sleep" display={`${sleep} hours`} min={4} max={10} step={0.5} value={sleep} onChange={setSleep} editable unit="hours" />
          <SliderRow icon={<Dumbbell className="h-4 w-4" />} label="Exercise" display={ACTIVITY_LABEL[activityIdx] ?? ''} min={0} max={4} step={1} value={activityIdx} onChange={setActivityIdx} />
          <SliderRow icon={<Droplets className="h-4 w-4" />} label="Water" display={`${water.toFixed(1)} litres`} min={0.5} max={4} step={0.1} value={water} onChange={setWater} editable unit="litres" />
          <SliderRow icon={<Brain className="h-4 w-4" />} label="Stress" display={stressLabel(stress)} min={1} max={10} step={1} value={stress} onChange={setStress} />
          <SliderRow icon={<Salad className="h-4 w-4" />} label="Diet" display={DIET_LABEL[dietIdx] ?? ''} min={0} max={3} step={1} value={dietIdx} onChange={setDietIdx} />
        </div>

        {/* Live readout */}
        <div className="rounded-2xl border border-ink-200/80 bg-ink-50/60 p-6 text-center dark:border-white/[0.06] dark:bg-ink-950/40">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500 dark:text-ink-400">Simulated wellness age</p>
          <motion.p
            key={sim.wellnessAge}
            initial={{ scale: 0.9, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="mt-1 bg-gradient-to-r from-brand-600 to-secondary-500 bg-clip-text text-6xl font-bold text-transparent"
          >
            {sim.wellnessAge}
          </motion.p>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">now: {baseAge}</p>
          <div className="mt-3">
            {delta === 0 ? (
              <span className="rounded-full bg-ink-100 px-3 py-1 text-sm font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-300">
                Same as now
              </span>
            ) : (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold',
                  delta < 0 ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger',
                )}
              >
                {delta < 0 ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                {Math.abs(delta)} year{Math.abs(delta) === 1 ? '' : 's'} {delta < 0 ? 'younger' : 'older'}
              </span>
            )}
          </div>
          <Button variant="ghost" size="sm" className="mt-4" onClick={reset} leftIcon={<RotateCcw className="h-4 w-4" />}>
            Reset to current
          </Button>
        </div>
      </div>
    </Card>
  );
}
