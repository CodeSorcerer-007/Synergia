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
      title: 'Organizations Share Clear Goals & Scoring Rules',
      summary:
        'A challenge starts with plain answers: what problem needs solving, what practical limits exist, and how finished work will be scored.',
      bullets: [
        'Choose whether individuals, teams, or both can apply',
        'Optional blind review keeps scoring focused purely on the work',
        'Any grant or stipend is handled directly by the sponsoring organization',
      ],
    },
    {
      num: '02',
      title: 'People Apply with Skills & Weekly Time',
      summary:
        'We suggest open projects that match your background and explain the reason in plain words. Applying takes just a few short answers.',
      bullets: [
        'Organizers can ask quick follow-up questions before deciding',
        'When accepted, your team and workspace open automatically',
        'You can check application updates or withdraw at any time',
      ],
    },
    {
      num: '03',
      title: 'Teams Work Together Inside a Private Space',
      summary:
        'Your team, organizers, and reviewers coordinate in one calm space with milestones, a visual task board, team chat, notes, and safe file uploads.',
      bullets: [
        'Live task and message updates without refreshing the page',
        'Save key decisions cleanly so nobody has to ask twice',
        'Share PDFs, spreadsheets, documents, and code links safely',
      ],
    },
    {
      num: '04',
      title: 'Fair Review & Public Case Study',
      summary:
        'Teams submit their completed package when ready. Reviewers grade each goal honestly, and approved work is published with real proof of impact.',
      bullets: [
        'Need changes? Reviewers leave specific notes so you can submit v2',
        'Every contributor keeps permanent credit on their profile',
        'Built-in dispute option lets contributors flag inaccurate records',
      ],
    },
  ];

  return (
    <div className="synergia-container py-12 space-y-12">
      <header className="max-w-3xl space-y-3 border-b border-[var(--border-hairline)] pb-8">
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
              Browse Open Challenges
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
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Publish a problem clearly, from application to verified solution
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          Set up your organization page in a minute, describe what needs solving in plain language,
          review applicants without spreadsheet chaos, and confirm finished work publicly.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button asChild size="lg">
            <Link to="/organizations/new">Create Organization Console</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/challenges">See Open Challenges</Link>
          </Button>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Simple Team Roles',
            desc: 'Share management with trusted teammates so project leads, admins, and members each see exactly what they need.',
          },
          {
            title: 'Guided Applicant Review',
            desc: 'Shortlist candidates, ask a quick question before deciding, and open a private team workspace in one click.',
          },
          {
            title: 'Clear Rubric Scoring',
            desc: 'Invite reviewers directly to finished deliverables, turn on blind scoring if helpful, and sign off on final results.',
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

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Platform Security &amp; Governance
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-5 space-y-2">
            <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Safe Sign-In &amp; Recovery Codes
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Modern password protection (Argon2id), rotating HttpOnly session cookies that guard
              against replay, and 8 single-use recovery codes saved at signup.
            </p>
          </Card>
          <Card className="p-5 space-y-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Private Team Workspace Controls
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Every workspace screen, live update stream, team discussion, and file download checks
              your project membership on the server before returning any data.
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
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card variant="subtle" className="p-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <ClipboardCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Off-Platform Award Policy</span>
          </div>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            SYNERGIA never processes, holds, escrows, or disburses monetary awards or grants. Any
            award or stipend displayed on a challenge brief is informational metadata managed
            directly outside the platform by the sponsoring organization.
          </p>
        </Card>

        <Card variant="subtle" className="p-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Showcase &amp; Demonstration Data Policy</span>
          </div>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Deployments with the showcase catalog enabled include clearly labeled illustrative
            organizations, challenges, workspaces, and sample solutions so visitors can inspect the
            full workflow. Showcase entries are database-flagged and cannot be confirmed as
            independently verified real-world outcomes.
          </p>
        </Card>
      </div>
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
                View Trust, Safety &amp; Verification Policy
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="synergia-container py-16 sm:py-24">
      <Card variant="elevated" className="mx-auto max-w-xl p-8 sm:p-10 space-y-5 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
          Error 404
        </p>
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Page not found
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            The link you followed may have moved or does not exist. Explore open challenges, browse
            verified solutions, or return to the homepage.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button asChild>
            <Link to="/challenges">
              Browse Open Challenges
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/solutions">Impact Registry</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/">Go to Home</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
