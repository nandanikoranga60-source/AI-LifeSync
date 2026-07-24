import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LineChart as LineChartIcon } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { SCENARIO_SERIES, seriesColor, toProjectionRows, type ProjectionRow } from './series';
import type { BiologicalAgeResult } from '../../types';

interface TooltipProps {
  active?: boolean;
  label?: string;
  payload?: { dataKey: string; value: number }[];
}

function ChartTooltip({ active, label, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-200 bg-white/95 p-3 text-sm shadow-lg backdrop-blur dark:border-ink-700 dark:bg-ink-900/95">
      <p className="mb-1.5 font-semibold text-ink-900 dark:text-white">{label}</p>
      <ul className="space-y-1">
        {SCENARIO_SERIES.map((s) => {
          const point = payload.find((p) => p.dataKey === s.dataKey);
          if (!point) return null;
          return (
            <li key={s.key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-ink-600 dark:text-ink-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: seriesColor(s.cssVar) }} />
                {s.shortLabel}
              </span>
              <span className="font-semibold tabular-nums text-ink-900 dark:text-white">{point.value}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Direct end-of-line label at the final (+20) horizon, so identity isn't colour-alone. */
function endLabel(color: string, lastIndex: number) {
  // Recharts' label content must return an SVG element — render an empty <g/> for
  // non-final points rather than null.
  return function EndLabel(props: { x?: number; y?: number; value?: number; index?: number }) {
    const { x, y, value, index } = props;
    if (index !== lastIndex || x == null || y == null) return <g />;
    return (
      <text x={x + 8} y={y} dy={4} fontSize={12} fontWeight={600} fill={color}>
        {value}
      </text>
    );
  };
}

export function ProjectionChart({ result }: { result: BiologicalAgeResult }) {
  const rows: ProjectionRow[] = toProjectionRows(result);
  const values = rows.flatMap((r) => [r.current, r.improved, r.optimized]);
  const min = Math.floor(Math.min(...values) - 2);
  const max = Math.ceil(Math.max(...values) + 2);
  const lastIndex = rows.length - 1;

  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <LineChartIcon className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-semibold text-ink-900 dark:text-white">Biological age projection</h3>
          <p className="text-sm text-ink-500 dark:text-ink-400">How each path compounds over 20 years.</p>
        </div>
      </div>

      {/* Legend — identity is never colour-alone */}
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {SCENARIO_SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2 text-sm text-ink-600 dark:text-ink-300">
            <span className="h-3 w-3 rounded-full" style={{ background: seriesColor(s.cssVar) }} />
            <span className="font-medium text-ink-800 dark:text-ink-100">{s.label}</span>
            <span className="text-xs text-ink-400">· {s.description}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 56, bottom: 4, left: -12 }}>
            <CartesianGrid vertical={false} stroke="currentColor" className="text-ink-200 dark:text-ink-800" strokeDasharray="3 3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'currentColor' }} className="text-ink-400" />
            <YAxis
              domain={[min, max]}
              tickLine={false}
              axisLine={false}
              width={40}
              tick={{ fontSize: 12, fill: 'currentColor' }}
              className="text-ink-400"
              label={{ value: 'Bio age', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'currentColor', className: 'text-ink-400' }}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'currentColor', strokeDasharray: 4, className: 'text-ink-300' }} />
            {SCENARIO_SERIES.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.dataKey}
                stroke={seriesColor(s.cssVar)}
                strokeWidth={2.5}
                dot={{ r: 3, strokeWidth: 0, fill: seriesColor(s.cssVar) }}
                activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--color-white, #fff)' }}
                isAnimationActive
                animationDuration={800}
                label={endLabel(seriesColor(s.cssVar), lastIndex)}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
