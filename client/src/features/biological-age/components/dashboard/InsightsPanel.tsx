import { Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import type { BiologicalAgeResult } from '../../types';

/** Plain-language AI insights explaining the result. */
export function InsightsPanel({ result }: { result: BiologicalAgeResult }) {
  if (!result.insights.length) return null;
  return (
    <Card glass>
      <div className="flex items-center gap-2 text-sm font-semibold text-brand-700 dark:text-brand-300">
        <Sparkles className="h-4 w-4" /> AI health insights
      </div>
      <ul className="mt-4 space-y-2.5">
        {result.insights.map((line, i) => (
          <li key={i} className="flex gap-2.5 text-sm text-ink-700 dark:text-ink-200">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
