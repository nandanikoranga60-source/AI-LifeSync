import type { BiologicalAgeResult } from '../../types';

/**
 * Scenario series metadata — the single source of truth for the dashboard's
 * categorical identity (label, order, colour). Colours are theme-aware CSS
 * variables defined in index.css and validated with the dataviz palette script.
 * Identity is never colour-alone: every chart pairs these with a legend and
 * direct labels.
 */
export interface ScenarioSeries {
  key: 'current' | 'improved' | 'optimized';
  /** dataKey used in the chart rows. */
  dataKey: 'current' | 'improved' | 'optimized';
  label: string;
  shortLabel: string;
  cssVar: string;
  description: string;
}

export const SCENARIO_SERIES: ScenarioSeries[] = [
  { key: 'current', dataKey: 'current', label: 'Current lifestyle', shortLabel: 'Current', cssVar: '--chart-current', description: 'Habits unchanged' },
  { key: 'improved', dataKey: 'improved', label: 'Improved lifestyle', shortLabel: 'Improved', cssVar: '--chart-improved', description: 'Realistic upgrades' },
  { key: 'optimized', dataKey: 'optimized', label: 'Optimized lifestyle', shortLabel: 'Optimized', cssVar: '--chart-optimized', description: 'Healthiest realistic' },
];

/** CSS-var colour reference for SVG stroke/fill. */
export const seriesColor = (cssVar: string): string => `var(${cssVar})`;

export interface ProjectionRow {
  label: string;
  yearOffset: number;
  current: number;
  improved: number;
  optimized: number;
}

/**
 * Build the chart rows: Today (all three equal to the current biological age) +
 * the 5 / 10 / 20-year horizons for each scenario.
 */
export function toProjectionRows(result: BiologicalAgeResult): ProjectionRow[] {
  const { currentBiologicalAge: c, scenarios } = result;
  return [
    { label: 'Today', yearOffset: 0, current: c, improved: c, optimized: c },
    { label: '+5 yrs', yearOffset: 5, current: scenarios.currentLifestyle.fiveYears, improved: scenarios.improvedLifestyle.fiveYears, optimized: scenarios.optimizedLifestyle.fiveYears },
    { label: '+10 yrs', yearOffset: 10, current: scenarios.currentLifestyle.tenYears, improved: scenarios.improvedLifestyle.tenYears, optimized: scenarios.optimizedLifestyle.tenYears },
    { label: '+20 yrs', yearOffset: 20, current: scenarios.currentLifestyle.twentyYears, improved: scenarios.improvedLifestyle.twentyYears, optimized: scenarios.optimizedLifestyle.twentyYears },
  ];
}
