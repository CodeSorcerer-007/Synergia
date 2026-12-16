import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input, SelectNative } from '@/components/ui/input';
import {
  Badge,
  Card,
  ShowcaseBadge,
  VerificationBadge,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { EmptyState } from '@/components/feedback/Feedback';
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
          className="w-full sm:w-60 font-mono text-xs"
        />
      </div>

      {auditLogs.length === 0 ? (
        <EmptyState
          title="No matching audit entries"
          description="No audit log events match the current action filter."
        />
      ) : (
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
                    <span className="text-[var(--text-muted)]">
                      {humanizeToken(log.resourceType)}
                    </span>
                  ) : null}
                </div>
                <span className="font-mono text-[var(--text-muted)] tnum">
                  {formatDateTime(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export function OrganizationsVerificationTab({ orgs, onUpdateVerification }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">
        Organization Verification Controls
      </h2>
      {orgs.length === 0 ? (
        <EmptyState
          title="No organizations registered yet"
          description="Organizations will appear here once created."
        />
      ) : (
        <Card>
          <div className="divide-y divide-[var(--border-hairline)]">
            {orgs.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/organizations/${o.slug}`}
                      className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                    >
                      {o.name}
                    </Link>
                    <VerificationBadge
                      status={o.verificationStatus || 'UNVERIFIED'}
                      showcase={Boolean(o.showcase)}
                    />
                    {o.showcase ? <ShowcaseBadge kind="organization" /> : null}
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {humanizeToken(o.orgType)} · {o.memberCount} member(s)
                  </p>
                </div>

                <SelectNative
                  aria-label={`Verification status for ${o.name}`}
                  value={o.verificationStatus}
                  onChange={(e) => onUpdateVerification(o.id, e.target.value)}
                  className="h-8 w-full sm:w-40 text-xs py-0"
                >
                  <option value="UNVERIFIED">Unverified</option>
                  <option value="VERIFIED">Verified</option>
                </SelectNative>
              </div>
            ))}
          </div>
        </Card>
      )}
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
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <Input
            value={userSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name or email..."
            aria-label="Search platform users"
            className="pl-8 w-full"
          />
        </div>
      </div>

      {users.length === 0 ? (
        <EmptyState
          title="No matching user accounts"
          description="Try clearing or adjusting your search query."
        />
      ) : (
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
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      @{u.username}
                    </span>
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{u.email}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={statusToBadgeVariant(u.status)}>{humanizeToken(u.status)}</Badge>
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
                        <option value="USER">Member</option>
                        <option value="MODERATOR">Moderator</option>
                        <option value="PLATFORM_ADMIN">Administrator</option>
                      </SelectNative>

                      <SelectNative
                        aria-label={`Account status for ${u.username}`}
                        value={u.status}
                        onChange={(e) => onStatusChange(u, e.target.value)}
                        className="h-7 w-auto text-xs py-0 px-2"
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="RESTRICTED">Restricted</option>
                        <option value="DEACTIVATED">Deactivated</option>
                      </SelectNative>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
