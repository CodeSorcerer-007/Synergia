import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  Lock,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  VerificationBadge,
} from '@/components/ui/primitives';

export function HowItWorksPage() {
  const stages = [
    {
      num: '01',
      title: 'Organizations Define Real Constraints & Weighted Rubrics',
      summary:
        'A challenge starts with an unambiguous problem statement, hard operational constraints, expected deliverables, eligibility terms, and rubric criteria whose percentage weights sum strictly to 100%.',
      bullets: [
        'Configurable SOLO, TEAM, or EITHER participation modes',
        'Optional blind evaluation hides team names during peer scoring',
        'Off-platform award metadata clearly separated from payment processing',
      ],
    },
    {
      num: '02',
      title: 'Builders Apply with Provenance & Availability',
      summary:
        'Deterministic matching surfaces relevant open challenges and explains every match reason without black-box scores. Builders apply with concrete engineering or domain proposals.',
      bullets: [
        'Clarification requests happen inside structured application history',
        'Acceptance atomically creates a team and provisions its workspace',
        'Applicants can withdraw or inspect full state transition timestamps',
      ],
    },
    {
      num: '03',
      title: 'Teams Execute Inside Scoped Workspaces',
      summary:
        'Accepted builders and organization managers coordinate inside a BOLA-isolated workspace with milestone targets, list and Kanban tasks, discussions, research sources, ADRs, and verified file attachments.',
      bullets: [
        'Live task, comment, and deliverable events push over STOMP/WebSocket',
        'Immutable Architecture Decision Records (ADRs) capture design tradeoffs',
        'Magic-byte validation enforces safe file uploads across PDFs, images, JSON, CSV, and ZIPs',
      ],
    },
    {
      num: '04',
      title: 'Versioned Deliverables, Rubric Scoring & Public Graduation',
      summary:
        'Teams release versioned deliverable packages (v1, v2+). Assigned evaluators score every criterion individually. Accepted work graduates to the Public Impact Registry with clear verification provenance.',
      bullets: [
        'Evaluators can request revisions with actionable feedback before re-submission',
        'Graduated solutions preserve team attribution and milestone records',
        'Contributors can formally dispute inaccurate records through an audited workflow',
      ],
    },
  ];

  return (
    <div className="synergia-container py-12 space-y-12">
      <header className="max-w-3xl space-y-3 border-b border-[var(--border-hairline)] pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Methodology
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          How SYNERGIA Works
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          Every stage is designed around real engineering execution: constrained problem briefs,
          isolated collaboration workspaces, criterion-based evaluation, and honest verification.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        {stages.map((st) => (
          <Card key={st.num} className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                STAGE {st.num}
              </span>
            </div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">{st.title}</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{st.summary}</p>
            <ul className="space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-secondary)]">
              {st.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-3.5 w-3.5 mt-0.5 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card
        variant="subtle"
        className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            See it live in the directory
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Browse active briefs or inspect completed solutions with verification tiers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/solutions">Impact Registry</Link>
          </Button>
          <Button asChild>
            <Link to="/challenges">
              Explore Challenges
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function ForOrganizationsPage() {
  return (
    <div className="synergia-container py-12 space-y-12">
      <header className="max-w-3xl space-y-3 border-b border-[var(--border-hairline)] pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Organizations &amp; Civic Labs
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Structured problem publishing from intake to verified handoff
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          Set up an organization console with scoped administrative roles, publish technical or
          field briefs, triage applicants, assign peer evaluators, and verify real-world outcomes.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button asChild size="lg">
            <Link to="/organizations/new">Create Organization Console</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/challenges">Inspect Live Briefs</Link>
          </Button>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Scoped Organization RBAC',
            desc: 'Separate OWNER, ADMIN, CHALLENGE_MANAGER, and MEMBER capabilities across invitations, publishing, and oversight.',
          },
          {
            title: 'Application Funnel & Clarifications',
            desc: 'Shortlist candidates, send direct clarification prompts, and provision team workspaces atomically on acceptance.',
          },
          {
            title: 'Independent Evaluator Assignment',
            desc: 'Invite reviewers directly to deliverables, enforce optional blind review, and compute weighted rubric scores.',
          },
        ].map((item) => (
          <Card key={item.title} className="p-5 space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">{item.title}</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.desc}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TrustAndSafetyPage() {
  return (
    <div className="synergia-container py-12 space-y-10">
      <header className="max-w-3xl space-y-3 border-b border-[var(--border-hairline)] pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Governance &amp; Security
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Trust, Safety &amp; Verification Policy
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          SYNERGIA prioritizes accurate verification claims, strict multi-tenant access controls,
          and clear disclosure of platform boundaries.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Impact Verification Tiers
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              status: 'PLATFORM_VERIFIED',
              desc: 'Audited by organization sign-off plus verifiable bench logs or reproducible repository validation.',
            },
            {
              status: 'PUBLISHER_CONFIRMED',
              desc: 'Directly confirmed by authorized organization managers after final rubric acceptance.',
            },
            {
              status: 'EVIDENCE_ATTACHED',
              desc: 'Supported by external evidence URLs or uploaded artifacts linked inside the public case study.',
            },
            {
              status: 'SELF_REPORTED',
              desc: 'Submitted metrics awaiting independent publisher confirmation; never displayed as verified.',
            },
          ].map((tier) => (
            <Card key={tier.status} className="p-4 space-y-2.5">
              <VerificationBadge status={tier.status} />
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{tier.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="p-5 space-y-2">
          <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Authentication &amp; Sessions
          </h3>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Argon2id password hashing, short-lived memory-bound JWTs, rotating HttpOnly refresh
            cookies with replay revocation, and 8 single-use recovery codes.
          </p>
        </Card>
        <Card className="p-5 space-y-2">
          <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Workspace Isolation (BOLA Defense)
          </h3>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Every workspace REST call, STOMP WebSocket subscription, SSE notification stream, and
            file download validates user membership server-side.
          </p>
        </Card>
        <Card className="p-5 space-y-2">
          <Scale className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Moderation &amp; Confidential Reporting
          </h3>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Reporter identity is masked from challenge owners. Affected owners can file structured
            appeals reviewed by moderators and recorded in immutable audit logs.
          </p>
        </Card>
      </section>

      <Card variant="subtle" className="p-6 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <ClipboardCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>Off-Platform Award Policy</span>
        </div>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          SYNERGIA never processes, holds, escrows, or disburses monetary awards or grants. Any
          award or stipend displayed on a challenge brief is informational metadata managed directly
          outside the platform by the sponsoring organization.
        </p>
      </Card>
    </div>
  );
}

export function LegalPage({ type }) {
  const isPrivacy = type === 'privacy';
  return (
    <div className="synergia-container py-12 max-w-3xl space-y-6">
      <header className="space-y-2 border-b border-[var(--border-hairline)] pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Policy
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          {isPrivacy ? 'Privacy Notice' : 'Terms of Participation'}
        </h1>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>
            {isPrivacy ? 'Data Handling & Export Rights' : 'Platform Conduct & Attribution'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          {isPrivacy ? (
            <>
              <p>
                SYNERGIA stores only the profile, application, workspace, and audit data necessary
                for collaborative execution and public solution attribution.
              </p>
              <p>
                Builders control profile visibility (Public, Members Only, or Private), matching
                opt-out settings, and can export a complete JSON copy of their account data or
                deactivate their account at any time from Account Settings.
              </p>
            </>
          ) : (
            <>
              <p>
                Organizations are responsible for honest challenge specifications, timely review,
                and any off-platform award commitments described in their challenge brief.
              </p>
              <p>
                Participants agree to submit original or properly attributed work, respect private
                workspace confidentiality boundaries, and represent validation metrics accurately.
              </p>
            </>
          )}
          <div className="pt-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/trust-and-safety">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                View Trust &amp; Verification Policy
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
