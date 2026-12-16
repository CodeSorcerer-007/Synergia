import { formatDate, formatMinorMoney } from '@/lib/utils';

export { formatDate, formatMinorMoney };

export function formatMoneyMinor(amountMinor, currency = 'INR') {
  return formatMinorMoney(amountMinor, currency);
}

const HUMAN_LABELS = {
  PUBLISHED: 'Open',
  DRAFT: 'Draft',
  PENDING_REVIEW: 'Awaiting Review',
  UNDER_REVIEW: 'Under Review',
  IN_REVIEW: 'Ready for Review',
  PAUSED: 'Paused',
  CLOSED: 'Closed',
  ARCHIVED: 'Archived',
  SUBMITTED: 'Submitted',
  SHORTLISTED: 'Shortlisted',
  CLARIFICATION_REQUESTED: 'Question Asked',
  ACCEPTED: 'Accepted',
  REJECTED: 'Declined',
  NOT_ACCEPTED: 'Not Selected',
  WITHDRAWN: 'Withdrawn',
  REVISION_REQUESTED: 'Revisions Requested',
  RESUBMITTED: 'Updated Version',
  FINALIZED: 'Decision Finalized',
  TEAM_LEAD: 'Team Lead',
  CONTRIBUTOR: 'Contributor',
  MENTOR: 'Advisor',
  OWNER: 'Owner',
  ADMIN: 'Admin',
  ORG_OWNER: 'Organization Owner',
  CHALLENGE_MANAGER: 'Project Manager',
  MODERATOR: 'Moderator',
  PLATFORM_ADMIN: 'Administrator',
  USER: 'Member',
  SOLO: 'Solo',
  TEAM: 'Team',
  EITHER: 'Solo or Team',
  BEGINNER: 'Beginner-Friendly',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
  EXPERT: 'Specialist',
  AVAILABLE: 'Available',
  LIMITED: 'Limited Hours',
  UNAVAILABLE: 'Unavailable',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  IN_PROGRESS: 'In Progress',
  BLOCKED: 'Blocked',
  TODO: 'To Do',
  PLANNED: 'Planned',
  PROPOSED: 'Proposed',
  PLATFORM_VERIFIED: 'Platform Verified',
  PUBLISHER_CONFIRMED: 'Publisher Confirmed',
  EVIDENCE_ATTACHED: 'Evidence Attached',
  SELF_REPORTED: 'Self Reported',
  UNVERIFIED: 'Unverified',
  VERIFIED: 'Verified',
  CIVIC: 'Civic Agency',
  NONPROFIT: 'Nonprofit',
  UNIVERSITY: 'School or University',
  COMMUNITY: 'Community Group',
  STARTUP: 'Startup',
  ENTERPRISE: 'Company',
  MEMBERS_ONLY: 'Members Only',
  SOFTWARE_SYSTEMS: 'Software & Civic Systems',
  PUBLIC_SERVICES: 'Public Services & Health',
  HARDWARE_IOT: 'Hardware & Field IoT',
  SUSTAINABILITY: 'Climate & Sustainability',
  ACCESSIBILITY: 'Accessibility & Inclusion',
  EDUCATION: 'Education & Open Learning',
};

export function formatMetricValue(value, unit) {
  if (value == null) return '';
  const cleanValue = String(value).replace(/\+-/g, '±').trim();
  if (!unit) return cleanValue;
  const cleanUnit = String(unit).trim();
  if (!cleanUnit) return cleanValue;
  return cleanUnit.startsWith('%') ? `${cleanValue}${cleanUnit}` : `${cleanValue} ${cleanUnit}`;
}

export function humanizeToken(value) {
  if (!value) return '';
  const key = String(value).trim().toUpperCase().replaceAll('-', '_');
  if (HUMAN_LABELS[key]) {
    return HUMAN_LABELS[key];
  }
  return String(value)
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatDateTime(value) {
  if (!value) return 'Not scheduled';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}
