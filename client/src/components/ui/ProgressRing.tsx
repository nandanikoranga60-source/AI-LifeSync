import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface ProgressRingProps {
  /** 0–100. */
  value: number;
  size?: number;
  stroke?: number;
  /** Explicit color, otherwise auto by value (red→amber→green). */
  color?: string;
  trackClassName?: string;
  className?: string;
  children?: ReactNode;
}

function autoColor(value: number): string {
  if (value >= 75) return '#10b981'; // green — optimized
  if (value >= 50) return '#f59e0b'; // warning
  return '#ef4444'; // danger
}

/** Circular progress gauge with centered content. */
export function ProgressRing({
  value,
  size = 128,
  stroke = 10,
  color,
  trackClassName,
  className,
  children,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const resolved = color ?? autoColor(clamped);

  return (
    <div
      className={cn('relative grid place-items-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className={cn('stroke-ink-200 dark:stroke-ink-800', trackClassName)}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          stroke={resolved}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
