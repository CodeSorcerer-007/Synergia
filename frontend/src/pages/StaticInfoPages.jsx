import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/primitives';
import { PLATFORM_DEFAULTS } from '@/models/types';

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">How SYNERGIA Works</h1>
      <p className="mt-3 text-base text-[var(--text-muted)]">
        SYNERGIA replaces vague brainstorming with structured problem definition, deterministic team
        formation, private execution workspaces, and transparent rubric evaluation.
      </p>

      <div className="mt-8 space-y-4">
        {[
          [
            '1. Structured Challenges',
            'Sponsoring organizations write clear problem statements, constraints, expected deliverables, and weighted scoring criteria totaling 100%.',
          ],
          [
            '2. Transparent Matching & Applications',
            'Builders maintain skill and availability profiles and submit concrete proposals. Deterministic matching explains exactly why a challenge or builder fits.',
          ],
          [
            '3. Collaborative Team Workspaces',
            'Accepted teams coordinate inside access-controlled workspaces featuring milestones, Kanban and list tasks, threaded discussions, research citations, and ADR decision records.',
          ],
          [
            '4. Versioned Delivery & Rubric Evaluation',
            'Teams submit versioned deliverable packages with evidence links and attachments. Assigned evaluators grade each rubric criterion objectively, supporting blind review when enabled.',
          ],
          [
            '5. Verifiable Impact Registry',
            'Finalized solutions graduate into public impact case studies showing team contributions, publisher confirmation, and baseline-referenced impact metrics.',
          ],
        ].map(([title, desc]) => (
          <Card key={title}>
            <CardContent className="pt-5">
              <h2 className="font-semibold text-[var(--text)]">{title}</h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">{desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/challenges">
            Browse Open Challenges <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/register">Create a Builder Account</Link>
        </Button>
      </div>
    </div>
  );
}

export function ForOrganizationsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
        For Sponsoring Organizations
      </h1>
      <p className="mt-3 text-base text-[var(--text-muted)]">
        Turn operational bottlenecks, civic engineering needs, and research hypotheses into
        well-scoped challenges executed by multidisciplinary builder teams.
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {[
          [
            'Role-Based Governance',
            'Manage multiple team members with Owner, Admin, Challenge Manager, and Member permissions and audit-logged changes.',
          ],
          [
            'Configurable Rubrics',
            'Define weighted criteria totaling 100%, set solo or team participation limits, and enable blind evaluation when fairness requires identity masking.',
          ],
          [
            'Application Funnel & Triage',
            'Shortlist candidates, request clarification directly inside the thread, assign accepted builders to existing or newly spun-up workspaces, or reject with clear feedback.',
          ],
          [
            'Direct Off-Platform Recognition',
            'Organizations may list informational grant or prize metadata. SYNERGIA never takes fees, processes payments, or holds escrow.',
          ],
        ].map(([title, desc]) => (
          <Card key={title}>
            <CardContent className="pt-5">
              <div className="flex items-center gap-2 text-[var(--accent)]">
                <CheckCircle2 className="h-4 w-4" />
                <h2 className="font-semibold text-[var(--text)]">{title}</h2>
              </div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/organizations/new">Register Organization Workspace</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/solutions">See Published Outcomes</Link>
        </Button>
      </div>
    </div>
  );
}

export function TrustAndSafetyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
        Trust, Safety &amp; Privacy Boundaries
      </h1>
      <p className="mt-3 text-base text-[var(--text-muted)]">
        SYNERGIA is designed around strict authorization isolation, confidential safety reporting,
        and honest verification states.
      </p>

      <div className="mt-8 space-y-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 font-semibold text-[var(--text)]">
              <Lock className="h-4 w-4 text-[var(--accent)]" />
              <h2>Private Workspace Isolation</h2>
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Workspaces, internal discussions, tasks, research notes, decisions, and uploaded
              attachments are strictly restricted to active team members, assigned evaluators (with
              read-only review privileges), and authorized challenge managers.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 font-semibold text-[var(--text)]">
              <ShieldAlert className="h-4 w-4 text-[var(--accent)]" />
              <h2>Content Reporting &amp; Appeals</h2>
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Authenticated users can report spam, misleading claims, harassment, or safety issues
              on challenges, solutions, comments, profiles, and organizations. Reporters remain
              confidential, and affected parties may submit appeals.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <h2 className="font-semibold text-[var(--text)]">
              Verification Labels &amp; Off-Platform Rewards
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Solutions and impact metrics clearly distinguish between Self-Reported,
              Evidence-Attached, Publisher-Confirmed, and Platform-Verified records, as well as
              Sample Demo records in development environments.
            </p>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              {PLATFORM_DEFAULTS.paymentDisclaimer}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
