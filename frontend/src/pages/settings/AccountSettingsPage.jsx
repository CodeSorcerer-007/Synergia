import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Copy, Download, KeyRound } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { FormField, PasswordInput } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlay';
import { useToast } from '@/components/feedback/Feedback';
import { SettingsNav } from '@/pages/settings/SettingsNav';

export function AccountSettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [rotatePassword, setRotatePassword] = useState('');
  const [rotatedCodes, setRotatedCodes] = useState(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const changePwdMutation = useMutation({
    mutationFn: (payload) => api.post('/auth/change-password', payload),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      notify({ title: 'Password updated cleanly', tone: 'success' });
    },
    onError: (err) =>
      notify({ title: 'Password update failed', description: err.message, tone: 'danger' }),
  });

  const rotateCodesMutation = useMutation({
    mutationFn: (payload) => api.post('/auth/recovery-codes/rotate', payload),
    onSuccess: (res) => {
      setRotatePassword('');
      setRotatedCodes(res.recoveryCodes || []);
      notify({ title: 'New 8 recovery codes generated', tone: 'success' });
    },
    onError: (err) =>
      notify({ title: 'Rotation failed', description: err.message, tone: 'danger' }),
  });

  const deactivateMutation = useMutation({
    mutationFn: () => api.post('/users/me/deactivate'),
    onSuccess: async () => {
      setDeactivateOpen(false);
      await logout();
      notify({ title: 'Account deactivated', tone: 'info' });
      navigate('/');
    },
    onError: (err) =>
      notify({ title: 'Deactivation failed', description: err.message, tone: 'danger' }),
  });

  const handleExportData = async () => {
    setExporting(true);
    try {
      const data = await api.get('/users/me/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `synergia-export-${user?.username || 'account'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify({ title: 'Personal data JSON exported', tone: 'success' });
    } catch (err) {
      notify({ title: 'Export failed', description: err.message, tone: 'danger' });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadCodes = () => {
    if (!rotatedCodes?.length) return;
    const blob = new Blob([`SYNERGIA Recovery Codes\n\n${rotatedCodes.join('\n')}\n`], {
      type: 'text/plain',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `synergia-recovery-codes-${user?.username || 'account'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="synergia-container py-10 max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Account &amp; Security Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Update your password, keep spare backup codes handy, or download a copy of your data.
        </p>
      </header>

      <SettingsNav active="account" />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                changePwdMutation.mutate({ currentPassword, newPassword });
              }}
            >
              <FormField label="Current Password" htmlFor="sec-cur-pwd" required>
                <PasswordInput
                  id="sec-cur-pwd"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </FormField>
              <FormField
                label="New Password"
                htmlFor="sec-new-pwd"
                required
                hint="Minimum 10 characters."
              >
                <PasswordInput
                  id="sec-new-pwd"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </FormField>
              <Button type="submit" loading={changePwdMutation.isPending}>
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rotate Recovery Codes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Remaining single-use codes:{' '}
              <strong className="font-mono text-[var(--text-primary)]">
                {user?.remainingRecoveryCodes ?? '—'}
              </strong>
              . Generating new codes invalidates previous unused codes immediately.
            </p>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                rotateCodesMutation.mutate({ currentPassword: rotatePassword });
              }}
            >
              <FormField label="Confirm Current Password" htmlFor="sec-rot-pwd" required>
                <PasswordInput
                  id="sec-rot-pwd"
                  autoComplete="current-password"
                  required
                  value={rotatePassword}
                  onChange={(e) => setRotatePassword(e.target.value)}
                />
              </FormField>
              <Button type="submit" variant="outline" loading={rotateCodesMutation.isPending}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Generate Fresh Recovery Codes
              </Button>
            </form>

            {rotatedCodes ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 font-mono text-xs">
                  {rotatedCodes.map((c) => (
                    <div key={c} className="rounded bg-[var(--bg-surface)] px-2 py-1 text-center">
                      {c}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(rotatedCodes.join('\n'));
                        notify({ title: 'Recovery codes copied', tone: 'success' });
                      } catch {
                        notify({ title: 'Could not access clipboard', tone: 'warning' });
                      }
                    }}
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Copy Codes
                  </Button>
                  <Button type="button" size="xs" variant="outline" onClick={handleDownloadCodes}>
                    <Download className="h-3 w-3" aria-hidden="true" />
                    Download .txt
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Data Portability &amp; Deactivation</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Download account JSON snapshot or deactivate access
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Exports profile details, skills, preferences, and links in structured JSON.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={exporting}
              onClick={handleExportData}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Personal JSON
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setDeactivateOpen(true)}
            >
              Deactivate Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Deactivate your SYNERGIA account?"
        description="Your active sessions will terminate immediately and your profile will no longer be visible. Published public impact records retain factual attribution."
        confirmLabel="Confirm Deactivation"
        loading={deactivateMutation.isPending}
        onConfirm={() => deactivateMutation.mutate()}
      />
    </div>
  );
}
