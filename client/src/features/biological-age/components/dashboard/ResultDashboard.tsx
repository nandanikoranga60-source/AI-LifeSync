import { motion } from 'framer-motion';
import { BiologicalAgeCard } from './BiologicalAgeCard';
import { InsightsPanel } from './InsightsPanel';
import { ProjectionChart } from './ProjectionChart';
import { ScenarioTimeline } from './ScenarioTimeline';
import { ImpactBreakdown } from './ImpactBreakdown';
import { RecommendationList } from './RecommendationList';
import type { BiologicalAgeResult } from '../../types';

/**
 * The full biological-age dashboard. Pure presentation over a
 * {@link BiologicalAgeResult} — identical whether the data came from the API or
 * the local engine, so it's testable and source-agnostic.
 */
export function ResultDashboard({ result }: { result: BiologicalAgeResult }) {
  const sections = [
    <BiologicalAgeCard key="card" result={result} />,
    <InsightsPanel key="insights" result={result} />,
    <ProjectionChart key="chart" result={result} />,
    <ScenarioTimeline key="timeline" result={result} />,
    <ImpactBreakdown key="impact" result={result} />,
    <RecommendationList key="recs" result={result} />,
  ];

  return (
    <div className="space-y-5">
      {sections.map((section, i) => (
        <motion.div
          key={section.key}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: i * 0.06 }}
        >
          {section}
        </motion.div>
      ))}
      <p className="px-2 text-center text-xs text-ink-400">{result.disclaimer}</p>
    </div>
  );
}
