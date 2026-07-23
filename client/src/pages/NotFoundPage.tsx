import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';

export function NotFoundPage() {
  return (
    <div className="grid min-h-full place-items-center px-6 text-center">
      <div>
        <Logo className="justify-center text-xl" />
        <p className="mt-8 text-6xl font-bold text-brand-600 dark:text-brand-400">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink-900 dark:text-white">
          This page hasn’t synced yet
        </h1>
        <p className="mt-2 text-ink-600 dark:text-ink-300">
          The page you’re looking for doesn’t exist or has moved.
        </p>
        <Link to="/" className="mt-8 inline-block">
          <Button>Back home</Button>
        </Link>
      </div>
    </div>
  );
}
