import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Copy, Download, KeyRound, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { api } from '@/lib/api/client';
import { loginSchema, recoverSchema, registerSchema } from '@/lib/validation/schemas';
import { SynergiaLogo } from '@/components/brand/SynergiaLogo';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/primitives';
import { InlineAlert, useToast } from '@/components/feedback/Feedback';

function sanitizeRedirectPath(raw) {
  if (typeof raw !== 'string') return '/dashboard';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return '/dashboard';
  }
  return trimmed;
}

export function LoginPage() {
  const { login, capabilities } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = sanitizeRedirectPath(searchParams.get('redirect'));
  const [serverError, setServerError] = useState(null);

  const demoQuery = useQuery({
    queryKey: ['system', 'demo-accounts'],
    queryFn: () => api.get('/system/demo-accounts', { skipAuthRefresh: true }),
    enabled: Boolean(capabilities?.demoAccountsEnabled),
    retry: false,
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await login(values);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to sign in. Please check your credentials.');
    }
  };

  const quickFill = (email) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', demoQuery.data?.password || '', { shouldValidate: true });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="mb-6 flex justify-center">
        <SynergiaLogo variant="lockup" height={30} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Sign in to SYNERGIA</CardTitle>
          <CardDescription>
            Access your builder workspaces, applications, and organizations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {serverError && (
            <div className="mb-4">
              <InlineAlert tone="danger" title="Sign-in failed" description={serverError} />
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Label htmlFor="login-email">Email address</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                className="mt-1.5"
                error={errors.email?.message}
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <Link
                  to="/recover"
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                className="mt-1.5"
                error={errors.password?.message}
                {...register('password')}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          {capabilities?.demoAccountsEnabled && demoQuery.data?.accounts?.length > 0 && (
            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Dev Quick-Fill Accounts
                </p>
                <Badge variant="warning">Dev Only</Badge>
              </div>
              <div className="mt-2.5 grid gap-2">
                {demoQuery.data.accounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => quickFill(acc.email)}
                    className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--accent)]"
                  >
                    <div>
                      <p className="font-semibold text-[var(--text)]">{acc.label}</p>
                      <p className="text-[var(--text-muted)]">{acc.email}</p>
                    </div>
                    <Badge variant="outline">{acc.role}</Badge>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
            New to SYNERGIA?{' '}
            <Link to="/register" className="font-medium text-[var(--accent)] hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [emailSent, setEmailSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '', termsAccepted: false },
  });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      const res = await registerAccount(values);
      if (res?.recoveryCodes?.length) {
        setRecoveryCodes(res.recoveryCodes);
        setEmailSent(Boolean(res.emailVerificationSent));
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setServerError(err.message || 'Registration failed.');
    }
  };

  const copyCodes = async () => {
    if (!recoveryCodes) return;
    await navigator.clipboard.writeText(recoveryCodes.join('\n'));
    toast({ title: 'Recovery codes copied', variant: 'success' });
  };

  const downloadCodes = () => {
    if (!recoveryCodes) return;
    const content = [
      'SYNERGIA One-Time Account Recovery Codes',
      'Store these codes in a secure location. Each code works once.',
      '',
      ...recoveryCodes,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'synergia-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (recoveryCodes) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <Card className="border-[var(--accent)]">
          <CardHeader>
            <div className="flex items-center gap-2 text-[var(--accent)]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
              <CardTitle>Save Your 8 One-Time Recovery Codes</CardTitle>
            </div>
            <CardDescription>
              Zero-cost deployments work without paid email delivery. Save these codes now—they are
              shown once and let you reset a forgotten password safely.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-sm">
              {recoveryCodes.map((code) => (
                <div
                  key={code}
                  className="rounded bg-[var(--surface)] px-2.5 py-1.5 text-center text-[var(--text)] border border-[var(--border)]"
                >
                  {code}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={copyCodes}>
                <Copy className="h-3.5 w-3.5" /> Copy all codes
              </Button>
              <Button variant="outline" size="sm" onClick={downloadCodes}>
                <Download className="h-3.5 w-3.5" /> Download .txt
              </Button>
            </div>

            {!emailSent && (
              <InlineAlert
                tone="info"
                title="Local/no-email verification mode"
                description="Email delivery is disabled in this environment, so keep your recovery codes safe for account recovery."
              />
            )}

            <Button
              className="w-full"
              onClick={() => navigate('/settings/profile', { replace: true })}
            >
              I have saved my recovery codes — Continue to Profile Setup
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="mb-6 flex justify-center">
        <SynergiaLogo variant="lockup" height={30} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Create a SYNERGIA account</CardTitle>
          <CardDescription>
            Join to build solutions or publish challenges with an organization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {serverError && (
            <div className="mb-4">
              <InlineAlert tone="danger" title="Registration failed" description={serverError} />
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Label htmlFor="reg-name">Display name</Label>
              <Input
                id="reg-name"
                type="text"
                autoComplete="name"
                className="mt-1.5"
                error={errors.displayName?.message}
                {...register('displayName')}
              />
              {errors.displayName && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.displayName.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="reg-email">Email address</Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                className="mt-1.5"
                error={errors.email?.message}
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="reg-password">Password (minimum 10 characters)</Label>
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                className="mt-1.5"
                error={errors.password?.message}
                {...register('password')}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.password.message}</p>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[var(--text-muted)] cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)]"
                {...register('termsAccepted')}
              />
              <span>
                I accept the SYNERGIA Trust &amp; Safety guidelines and understand challenge rewards
                are handled off-platform.
              </span>
            </label>
            {errors.termsAccepted && (
              <p className="text-xs text-[var(--danger)]">{errors.termsAccepted.message}</p>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[var(--accent)] hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function RecoverPage() {
  const { recover } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(recoverSchema),
    defaultValues: { email: '', recoveryCode: '', newPassword: '' },
  });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await recover(values);
      toast({
        title: 'Password reset succeeded',
        description: 'You are now signed in.',
        variant: 'success',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Recovery failed. Verify your email and unused recovery code.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle>Recover Account with Recovery Code</CardTitle>
          <CardDescription>
            Enter your email address and one of your 8 single-use recovery codes to set a new
            password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {serverError && (
            <div className="mb-4">
              <InlineAlert tone="danger" title="Recovery failed" description={serverError} />
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Label htmlFor="rec-email">Email address</Label>
              <Input
                id="rec-email"
                type="email"
                className="mt-1.5"
                error={errors.email?.message}
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="rec-code">Single-use recovery code</Label>
              <Input
                id="rec-code"
                type="text"
                placeholder="ABCDE-FGHJK"
                className="mt-1.5 font-mono"
                error={errors.recoveryCode?.message}
                {...register('recoveryCode')}
              />
              {errors.recoveryCode && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.recoveryCode.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="rec-pw">New password (min 10 characters)</Label>
              <Input
                id="rec-pw"
                type="password"
                className="mt-1.5"
                error={errors.newPassword?.message}
                {...register('newPassword')}
              />
              {errors.newPassword && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.newPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Recovering…' : 'Reset password & sign in'}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-[var(--text-muted)]">
            Remembered your password?{' '}
            <Link to="/login" className="font-medium text-[var(--accent)] hover:underline">
              Back to sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const token = searchParams.get('token');
  const [status, setStatus] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      try {
        await api.post('/auth/verify-email', { token });
        await refreshUser();
        if (active) setStatus('verified');
      } catch (err) {
        if (active) {
          setStatus('error');
          setMessage(err.message || 'Verification token invalid or expired.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [token, refreshUser]);

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          {status === 'verifying' && (
            <p className="text-sm text-[var(--text-muted)]">Verifying your email address…</p>
          )}
          {status === 'verified' && (
            <>
              <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--success)]" />
              <h1 className="text-lg font-semibold">Email verified</h1>
              <p className="text-sm text-[var(--text-muted)]">
                Your email address is now confirmed.
              </p>
              <Button asChild>
                <Link to="/dashboard">Go to Dashboard</Link>
              </Button>
            </>
          )}
          {(status === 'error' || status === 'missing') && (
            <>
              <ShieldAlert className="mx-auto h-10 w-10 text-[var(--danger)]" />
              <h1 className="text-lg font-semibold">Verification incomplete</h1>
              <p className="text-sm text-[var(--text-muted)]">
                {message || 'No verification token was provided.'}
              </p>
              <Button variant="outline" asChild>
                <Link to="/dashboard">Return to Dashboard</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
