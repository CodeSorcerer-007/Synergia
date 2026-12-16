import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, CheckCircle2, Copy, Download, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { api } from '@/lib/api/client';
import { loginSchema, recoverSchema, registerSchema } from '@/lib/validation/schemas';
import { SynergiaLogo } from '@/components/brand/SynergiaLogo';
import { Button } from '@/components/ui/button';
import { Checkbox, FormField, Input, PasswordInput } from '@/components/ui/input';
import { Badge, Card } from '@/components/ui/primitives';
import { InlineAlert, useToast } from '@/components/feedback/Feedback';
import { sanitizeRedirectPath } from '@/lib/utils';

function AuthSplitShell({ title, subtitle, sideTitle, sidePoints, children }) {
  return (
    <div className="synergia-container py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-12 lg:items-start">
        <div className="hidden lg:block lg:col-span-5 space-y-6 pt-4">
          <SynergiaLogo lockup />
          <div className="space-y-2">
            <p className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {sideTitle}
            </p>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Private team workspaces, clear scoring rules, and backup access codes so you never get
              stuck or lose your work.
            </p>
          </div>
          <ul className="space-y-3 border-t border-[var(--border-hairline)] pt-5 text-sm text-[var(--text-secondary)]">
            {sidePoints.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5">
                <ShieldCheck
                  className="h-4 w-4 mt-0.5 shrink-0 text-[var(--accent)]"
                  aria-hidden="true"
                />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          <div className="mb-6 flex justify-center lg:hidden">
            <SynergiaLogo lockup />
          </div>
          <Card variant="elevated" className="p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {title}
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
            </div>
            {children}
          </Card>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login, demoAccounts } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { notify } = useToast();
  const [serverError, setServerError] = useState(null);
  const redirectTarget = sanitizeRedirectPath(searchParams.get('redirect'));

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await login({ email: values.email, password: values.password });
      notify({ title: 'Signed in', description: 'Welcome back to SYNERGIA.', tone: 'success' });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Sign-in failed. Verify your email and password.');
    }
  };

  return (
    <AuthSplitShell
      title="Sign in to SYNERGIA"
      subtitle={
        redirectTarget && redirectTarget !== '/dashboard'
          ? 'Sign in and we will take you right back to what you were viewing.'
          : 'Pick up where you left off with your teams, applications, and saved projects.'
      }
      sideTitle="Safe, worry-free access"
      sidePoints={[
        'Your private team workspaces stay visible only to invited collaborators.',
        'Keep your account protected automatically with built-in sign-in safeguards.',
        'Use any saved backup code to reset your password in seconds.',
      ]}
    >
      {serverError ? (
        <InlineAlert tone="danger" title="Sign-in failed" description={serverError} />
      ) : null}

      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormField
          label="Email address"
          htmlFor="login-email"
          required
          error={form.formState.errors.email?.message}
        >
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="ananya@civicgroup.in"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="login-password"
          required
          error={form.formState.errors.password?.message}
          labelAside={
            <Link
              to="/recover"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            error={form.formState.errors.password?.message}
            {...form.register('password')}
          />
        </FormField>

        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Sign in
        </Button>
      </form>

      {demoAccounts?.length ? (
        <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Dev Quick-Fill Accounts
            </p>
            <Badge variant="warning">Dev Only</Badge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  form.setValue('email', acc.email, { shouldValidate: true });
                  form.setValue('password', acc.password, { shouldValidate: true });
                  setServerError(null);
                }}
                className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 px-3 py-2 text-left text-xs transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">{acc.label}</p>
                  <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                    {acc.email}
                  </p>
                </div>
                <Badge variant="outline">{acc.role}</Badge>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <p className="text-center text-xs text-[var(--text-muted)]">
        New to SYNERGIA?{' '}
        <Link to="/register" className="font-medium text-[var(--accent)] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [serverError, setServerError] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [copied, setCopied] = useState(false);

  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      termsAccepted: false,
    },
  });

  const watchedPassword = form.watch('password') || '';

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      const res = await registerAccount(values);
      notify({
        title: 'Account created',
        description: 'Save your 8 one-time recovery codes before proceeding.',
        tone: 'success',
      });
      setRecoveryCodes(res.recoveryCodes || []);
    } catch (err) {
      setServerError(err.message || 'Registration failed.');
    }
  };

  if (recoveryCodes) {
    const codeText = recoveryCodes.join('\n');
    return (
      <div className="synergia-container py-12 max-w-2xl">
        <Card variant="elevated" className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--success-soft)] text-[var(--success)]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Save Your 8 One-Time Recovery Codes
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Take 10 seconds to copy or download these backup codes. Because we don&apos;t rely
                on password-reset emails, any single code lets you sign back in if you forget your
                password.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 font-mono text-sm">
            {recoveryCodes.map((code) => (
              <div
                key={code}
                className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-center font-medium text-[var(--text-primary)] select-all"
              >
                {code}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(codeText);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  } catch {
                    notify({ title: 'Copy manually from the list above', tone: 'info' });
                  }
                }}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy all codes'}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const blob = new Blob([`SYNERGIA One-Time Recovery Codes\n\n${codeText}\n`], {
                    type: 'text/plain',
                  });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'synergia-recovery-codes.txt';
                  link.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download .txt</span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => navigate('/dashboard')}
              >
                Skip to Dashboard
              </Button>
              <Button type="button" size="lg" onClick={() => navigate('/settings/profile')}>
                Continue to Profile Setup
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <AuthSplitShell
      title="Join SYNERGIA"
      subtitle="Create one free account to join teams, offer your skills, or post a problem for your organization."
      sideTitle="Simple from day one"
      sidePoints={[
        'Free to join with no credit cards or extra fees.',
        'Includes 8 backup recovery codes in case you forget your password.',
        'Control who sees your profile and recommendations anytime in Settings.',
      ]}
    >
      {serverError ? (
        <InlineAlert tone="danger" title="Registration error" description={serverError} />
      ) : null}

      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormField
          label="Display name"
          htmlFor="reg-name"
          required
          error={form.formState.errors.displayName?.message}
        >
          <Input
            id="reg-name"
            placeholder="Ananya Rao"
            error={form.formState.errors.displayName?.message}
            {...form.register('displayName')}
          />
        </FormField>

        <FormField
          label="Email address"
          htmlFor="reg-email"
          required
          error={form.formState.errors.email?.message}
        >
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="ananya@example.in"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="reg-password"
          required
          error={form.formState.errors.password?.message}
          hint="Minimum 10 characters recommended with mixed letters, numbers, or symbols."
        >
          <PasswordInput
            id="reg-password"
            autoComplete="new-password"
            placeholder="At least 10 characters"
            error={form.formState.errors.password?.message}
            {...form.register('password')}
          />
        </FormField>

        <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-muted)]">
          <span className={watchedPassword.length >= 10 ? 'text-[var(--success)] font-medium' : ''}>
            {watchedPassword.length >= 10 ? '✓ ' : ''}10+ characters ({watchedPassword.length})
          </span>
          <span
            className={/[0-9]/.test(watchedPassword) ? 'text-[var(--success)] font-medium' : ''}
          >
            {/[0-9]/.test(watchedPassword) ? '✓ ' : ''}Includes a number
          </span>
          <span
            className={
              /[^A-Za-z0-9]/.test(watchedPassword) ? 'text-[var(--success)] font-medium' : ''
            }
          >
            {/[^A-Za-z0-9]/.test(watchedPassword) ? '✓ ' : ''}Includes a symbol
          </span>
        </div>

        <div className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3">
          <label
            htmlFor="reg-terms"
            className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)] cursor-pointer"
          >
            <Checkbox
              id="reg-terms"
              className="mt-0.5"
              error={form.formState.errors.termsAccepted?.message}
              {...form.register('termsAccepted')}
            />
            <span>
              I agree to SYNERGIA&apos;s{' '}
              <Link to="/terms" className="font-medium text-[var(--accent)] hover:underline">
                Terms of Participation
              </Link>{' '}
              and{' '}
              <Link
                to="/trust-and-safety"
                className="font-medium text-[var(--accent)] hover:underline"
              >
                Trust, Safety &amp; Verification Policy
              </Link>
              .
            </span>
          </label>
          {form.formState.errors.termsAccepted ? (
            <p role="alert" className="text-xs text-[var(--danger)]">
              {form.formState.errors.termsAccepted.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="text-center text-xs text-[var(--text-muted)]">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[var(--accent)] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export function RecoverPage() {
  const { recover } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [serverError, setServerError] = useState(null);

  const form = useForm({
    resolver: zodResolver(recoverSchema),
    defaultValues: { email: '', recoveryCode: '', newPassword: '' },
  });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await recover(values);
      notify({
        title: 'Password reset',
        description: 'Your single-use recovery code was consumed and your session is active.',
        tone: 'success',
      });
      navigate('/dashboard');
    } catch (err) {
      setServerError(err.message || 'Could not reset password.');
    }
  };

  return (
    <AuthSplitShell
      title="Recover Your Account"
      subtitle="Enter your email address and one of the 8 backup recovery codes you saved at signup."
      sideTitle="Get back in without waiting for email"
      sidePoints={[
        'Works immediately, with no waiting for reset emails to arrive.',
        'Each backup code works once, keeping older codes safe.',
        'Signs out older devices automatically once your new password is saved.',
      ]}
    >
      {serverError ? (
        <InlineAlert tone="danger" title="Recovery failed" description={serverError} />
      ) : null}

      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormField
          label="Email address"
          htmlFor="rec-email"
          required
          error={form.formState.errors.email?.message}
        >
          <Input
            id="rec-email"
            type="email"
            autoComplete="email"
            placeholder="ananya@example.in"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
        </FormField>

        <FormField
          label="Single-use recovery code"
          htmlFor="rec-code"
          required
          error={form.formState.errors.recoveryCode?.message}
        >
          <Input
            id="rec-code"
            className="font-mono uppercase"
            placeholder="ABCDE-FGHJK"
            error={form.formState.errors.recoveryCode?.message}
            {...form.register('recoveryCode')}
          />
        </FormField>

        <FormField
          label="New password"
          htmlFor="rec-password"
          required
          error={form.formState.errors.newPassword?.message}
        >
          <PasswordInput
            id="rec-password"
            autoComplete="new-password"
            placeholder="Minimum 10 characters"
            error={form.formState.errors.newPassword?.message}
            {...form.register('newPassword')}
          />
        </FormField>

        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          <Lock className="h-4 w-4" aria-hidden="true" />
          Reset password
        </Button>
      </form>

      <p className="text-center text-xs text-[var(--text-muted)]">
        Remembered your password?{' '}
        <Link to="/login" className="font-medium text-[var(--accent)] hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const { isAuthenticated } = useAuth();
  const { notify } = useToast();

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!token.trim()) return;
    setStatus('submitting');
    try {
      await api.post('/auth/verify-email', { token: token.trim() });
      setStatus('success');
      setMessage('Email address verified successfully.');
      notify({ title: 'Email verified', tone: 'success' });
    } catch (err) {
      setStatus('error');
      setMessage(err.message || 'Verification failed or token expired.');
    }
  };

  return (
    <div className="synergia-container py-14 max-w-lg">
      <Card variant="elevated" className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">Verify Email Address</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Confirm ownership of your email address using the verification token sent to your inbox.
          </p>
        </div>

        {status === 'success' ? (
          <InlineAlert
            tone="success"
            title="Verified"
            description={message}
            action={
              <Button asChild size="sm">
                <Link to="/dashboard">Open Dashboard</Link>
              </Button>
            }
          />
        ) : null}

        {status === 'error' ? (
          <InlineAlert tone="danger" title="Verification error" description={message} />
        ) : null}

        <form className="space-y-4" onSubmit={handleVerify}>
          <FormField label="Verification Token" htmlFor="verify-token" required>
            <Input
              id="verify-token"
              className="font-mono"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste verification token"
            />
          </FormField>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {isAuthenticated ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    await api.post('/auth/resend-verification');
                    notify({
                      title: 'Verification requested',
                      description:
                        'If transactional email is configured, a new link has been queued.',
                      tone: 'info',
                    });
                  } catch (err) {
                    notify({ title: 'Request failed', description: err.message, tone: 'danger' });
                  }
                }}
              >
                Resend email
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" loading={status === 'submitting'}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Verify Email
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
