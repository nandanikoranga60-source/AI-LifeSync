import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface Feature {
  title: string;
  detail: string;
  to?: string;
}

const FEATURES: Feature[] = [
  { title: 'Wellness Age', detail: 'Module 3 — estimate your lifestyle age', to: '/wellness-age' },
  { title: 'Health Profile', detail: 'Module 2 — tell us about you' },
  { title: 'Nutrition Analyzer', detail: 'Module 4 — track what you eat' },
  { title: 'AI Diet Planner', detail: 'Module 5 — meals for your goals' },
];

/** Authenticated landing. The full dashboard arrives in Module 10. */
export function AppHomePage() {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const initials = (user?.name ?? '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-full">
      <header className="border-b border-ink-200 dark:border-ink-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Logo />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-600 text-sm font-semibold text-white">
              {initials}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight text-ink-900 dark:text-white">
          Welcome, {user?.name?.split(' ')[0] ?? 'there'} 👋
        </h1>
        <p className="mt-2 text-ink-600 dark:text-ink-300">
          Your account is ready. Here’s what’s coming to your dashboard.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <Card className="md:col-span-1">
            <h2 className="text-sm font-medium text-ink-500 dark:text-ink-400">Signed in as</h2>
            <p className="mt-1 font-semibold text-ink-900 dark:text-white">{user?.name}</p>
            <p className="text-sm text-ink-600 dark:text-ink-300">{user?.email}</p>
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-500 dark:text-ink-400">Provider</dt>
                <dd className="font-medium text-ink-800 dark:text-ink-100">{user?.provider}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-500 dark:text-ink-400">Email verified</dt>
                <dd className="font-medium text-ink-800 dark:text-ink-100">
                  {user?.emailVerified ? 'Yes' : 'No'}
                </dd>
              </div>
            </dl>
            <Button
              variant="outline"
              className="mt-6 w-full"
              disabled={loggingOut}
              onClick={async () => {
                setLoggingOut(true);
                await logout();
              }}
            >
              {loggingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </Card>

          <Card className="md:col-span-2">
            <h2 className="text-sm font-medium text-ink-500 dark:text-ink-400">Your tools</h2>
            <ul className="mt-3 divide-y divide-ink-100 dark:divide-ink-800">
              {FEATURES.map((feature) => {
                const row = (
                  <div className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium text-ink-900 dark:text-white">{feature.title}</p>
                      <p className="text-sm text-ink-500 dark:text-ink-400">{feature.detail}</p>
                    </div>
                    {feature.to ? (
                      <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                        Try now →
                      </span>
                    ) : (
                      <span className="rounded-full bg-ink-100 px-3 py-1 text-xs font-medium text-ink-500 dark:bg-ink-800 dark:text-ink-300">
                        Soon
                      </span>
                    )}
                  </div>
                );
                return (
                  <li key={feature.title}>
                    {feature.to ? (
                      <Link to={feature.to} className="block transition hover:opacity-80">
                        {row}
                      </Link>
                    ) : (
                      row
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </main>
    </div>
  );
}
