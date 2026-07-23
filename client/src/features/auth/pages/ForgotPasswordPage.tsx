import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../AuthLayout';
import { authApi } from '../api';
import { fieldErrors, forgotPasswordSchema } from '../validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';
import { toApiError } from '@/services/api-client';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  // With no email provider wired, the API returns a dev token so the flow is testable.
  const [devToken, setDevToken] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(fieldErrors(parsed.error).email);
      return;
    }
    setError(undefined);
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(parsed.data.email);
      setDevToken(res.devToken ?? null);
      setDone(true);
    } catch (err) {
      setFormError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we’ll send you a reset link."
      footer={
        <span>
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Back to sign in
          </Link>
        </span>
      }
    >
      {done ? (
        <div className="space-y-4">
          <Alert tone="success">
            If an account exists for that email, a reset link is on its way.
          </Alert>
          {devToken ? (
            <Alert tone="info">
              <span className="font-medium">Dev mode:</span> no email service is configured, so use
              this reset link directly:
              <Link
                to={`/reset-password?token=${devToken}`}
                className="mt-2 block break-all font-semibold text-brand-700 underline dark:text-brand-300"
              >
                /reset-password?token={devToken.slice(0, 12)}…
              </Link>
            </Alert>
          ) : null}
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={error}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
