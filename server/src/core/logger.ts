/* Minimal structured logger. Swap for pino/winston in production without touching call sites. */
import { isProduction } from '../config/env';

type Level = 'debug' | 'info' | 'warn' | 'error';

function emit(level: Level, message: string, meta?: Record<string, unknown>): void {
  const entry = {
    level,
    time: new Date().toISOString(),
    message,
    ...(meta ?? {}),
  };
  const line = isProduction ? JSON.stringify(entry) : `[${level.toUpperCase()}] ${message}`;
  const payload = isProduction ? line : meta ? [line, meta] : [line];
  const sink =
    level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  sink(...(Array.isArray(payload) ? payload : [payload]));
}

export const logger = {
  debug: (message: string, meta?: Record<string, unknown>) => emit('debug', message, meta),
  info: (message: string, meta?: Record<string, unknown>) => emit('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => emit('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => emit('error', message, meta),
};
