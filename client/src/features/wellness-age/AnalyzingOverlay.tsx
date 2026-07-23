import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, Check } from 'lucide-react';

const MESSAGES = [
  'Analyzing lifestyle…',
  'Calculating health score…',
  'Comparing with population…',
  'Predicting wellness age…',
  'Generating AI recommendations…',
];

/** Full-screen "AI is thinking" animation shown while the analysis runs. */
export function AnalyzingOverlay() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => Math.min(MESSAGES.length - 1, i + 1));
    }, 900);
    return () => clearInterval(id);
  }, []);

  const progress = ((index + 1) / MESSAGES.length) * 100;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 grid place-items-center bg-ink-950/40 p-6 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass w-full max-w-sm rounded-3xl p-8 text-center shadow-[var(--shadow-glow)]"
      >
        {/* Pulsing AI core */}
        <div className="relative mx-auto grid h-24 w-24 place-items-center">
          <motion.span
            className="absolute inset-0 rounded-full bg-brand-500/20"
            animate={{ scale: [1, 1.35, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.span
            className="absolute inset-2 rounded-full border-2 border-brand-500/40 border-t-brand-600"
            animate={{ rotate: 360 }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
          />
          <span className="relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-secondary-500 text-white">
            <Brain className="h-7 w-7" />
          </span>
        </div>

        <h2 className="mt-6 text-lg font-bold text-ink-900 dark:text-white">Analyzing your wellness</h2>
        <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">Our AI is reviewing your profile.</p>

        {/* Progress */}
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-ink-200/70 dark:bg-ink-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-brand-600 to-secondary-500"
            initial={{ width: '8%' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>

        {/* Step messages */}
        <ul className="mt-6 space-y-2 text-left">
          {MESSAGES.map((msg, i) => {
            const done = i < index;
            const active = i === index;
            return (
              <li
                key={msg}
                className={
                  'flex items-center gap-2 text-sm transition-colors ' +
                  (done || active ? 'text-ink-800 dark:text-ink-100' : 'text-ink-400')
                }
              >
                {done ? (
                  <Check className="h-4 w-4 text-secondary-500" />
                ) : active ? (
                  <motion.span
                    className="h-2 w-2 rounded-full bg-brand-600"
                    animate={{ scale: [1, 1.5, 1] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                  />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-ink-300 dark:bg-ink-700" />
                )}
                {msg}
              </li>
            );
          })}
        </ul>
      </motion.div>
    </motion.div>
  );
}
