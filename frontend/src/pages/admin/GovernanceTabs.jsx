import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input, SelectNative } from '@/components/ui/input';
import { Badge, Card, VerificationBadge, statusToBadgeVariant } from '@/components/ui/primitives';
import { formatDateTime, humanizeToken } from '@/lib/formatters';

export function AuditLogsTab({ auditLogs, auditActionFilter, onFilterChange }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Immutable Audit Trail</h2>
        <Input
          value={auditActionFilter}
          onChange={(e) => onFilterChange(e.target.value)}
          placeholder="Filter by action code..."
          aria-label="Filter audit logs"
          className="w-60 font-mono text-xs"
        />
      </div>

      <Card>
        <div className="divide-y divide-[var(--border-hairline)]">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="font-mono">
                  {log.action}
                </Badge>
                <span className="font-medium text-[var(--text-primary)]">
                  {log.actorEmail || 'system'}
                </span>
                {log.resourceType ? (
                  <span className="text-[var(--text-muted)]">{log.resourceType}</span>
                ) : null}
              </div>
              <span className="font-mono text-[var(--text-muted)] tnum">
                {formatDateTime(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function OrganizationsVerificationTab({ orgs, onUpdateVerification }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">
        Organization Verification Controls
      </h2>
      <Card>
        <div className="divide-y divide-[var(--border-hairline)]">
          {orgs.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/organizations/${o.slug}`}
                    className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                  >
                    {o.name}
                  </Link>
                  <VerificationBadge status={o.verificationStatus || 'UNVERIFIED'} />
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {humanizeToken(o.orgType)} · {o.memberCount} member(s)
                </p>
              </div>

              <SelectNative
                aria-label={`Verification status for ${o.name}`}
                value={o.verificationStatus}
                onChange={(e) => onUpdateVerification(o.id, e.target.value)}
                className="h-8 w-40 text-xs py-0"
              >
                <option value="UNVERIFIED">Unverified</option>
                <option value="VERIFIED">Verified</option>
              </SelectNative>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function UsersGovernanceTab({
  currentUserId,
  users,
  userSearch,
  onSearchChange,
  onRoleChange,
  onStatusChange,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Platform User Accounts</h2>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <Input
            value={userSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name or email..."
            aria-label="Search platform users"
            className="pl-8 w-64"
          />
        </div>
      </div>

      <Card>
        <div className="divide-y divide-[var(--border-hairline)]">
          {users.map((u) => (
            <div
              key={u.userId}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-medium text-[var(--text-primary)]">
                  {u.displayName}{' '}
                  <span className="font-mono text-xs text-[var(--text-muted)]">@{u.username}</span>
                </p>
                <p className="text-xs text-[var(--text-muted)]">{u.email}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={statusToBadgeVariant(u.status)}>{u.status}</Badge>
                {u.userId === currentUserId ? (
                  <Badge variant="accent">Current Admin Session</Badge>
                ) : (
                  <>
                    <SelectNative
                      aria-label={`Platform role for ${u.username}`}
                      value={u.platformRole}
                      onChange={(e) => onRoleChange(u, e.target.value)}
                      className="h-7 w-auto text-xs py-0 px-2"
                    >
                      <option value="USER">USER</option>
                      <option value="MODERATOR">MODERATOR</option>
                      <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
                    </SelectNative>

                    <SelectNative
                      aria-label={`Account status for ${u.username}`}
                      value={u.status}
                      onChange={(e) => onStatusChange(u, e.target.value)}
                      className="h-7 w-auto text-xs py-0 px-2"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="RESTRICTED">RESTRICTED</option>
                      <option value="DEACTIVATED">DEACTIVATED</option>
                    </SelectNative>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
