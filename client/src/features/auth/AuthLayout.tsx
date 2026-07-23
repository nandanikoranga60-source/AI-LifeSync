import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface AuthLayoutProps {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Split-screen auth shell: brand panel + form card. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-ink-950 lg:block">
        <div className="absolute -top-24 -left-16 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-accent-500/25 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/">
            <Logo className="text-white" />
          </Link>
          <div>
            <p className="text-sm font-medium text-brand-300">Predict. Personalize. Prevent.</p>
            <h2 className="mt-3 max-w-sm text-3xl font-bold text-white">
              Turn everyday habits into a clear wellness picture.
            </h2>
            <p className="mt-4 max-w-sm text-ink-300">
              Wellness age, nutrition analysis, and a coach that explains it all in plain English.
            </p>
          </div>
          <p className="text-xs text-ink-400">Educational wellness tool — not medical advice.</p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between p-6 lg:justify-end">
          <Link to="/" className="lg:hidden">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16">
          <div className="w-full max-w-sm">
            <h1 className="text-2xl font-bold tracking-tight text-ink-900 dark:text-white">
              {title}
            </h1>
            <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">{subtitle}</p>
            <div className="mt-8">{children}</div>
            {footer ? <div className="mt-6 text-sm text-ink-600 dark:text-ink-300">{footer}</div> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
