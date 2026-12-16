import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, FolderGit2, Layers, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, SectionHeader } from '@/components/ui/primitives';

export function HowItWorksStrip() {
  return (
    <section className="bg-[var(--bg-surface)] py-12 sm:py-16">
      <div className="synergia-container space-y-10">
        <SectionHeader
          eyebrow="Step by Step"
          title="Four clear steps from problem to finished solution"
          description="Whether you are technical or completely new to project tools, every step shows you clearly what comes next."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link to="/how-it-works">Read step-by-step guide</Link>
            </Button>
          }
        />

        <div className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--border-hairline)] md:grid-cols-4">
          {[
            {
              num: '01',
              title: 'Post a Clear Problem',
              body: 'Organizations share what isn’t working, what skills can help, and a simple checklist of what reviewers will look for.',
            },
            {
              num: '02',
              title: 'Review & Pick a Team',
              body: 'Interested builders apply in minutes. Organizers can ask quick questions and turn accepted applicants into an active team.',
            },
            {
              num: '03',
              title: 'Build Together in Private',
              body: 'Your team tracks tasks, shares files, chats, and saves key decisions in a clean, organized workspace.',
            },
            {
              num: '04',
              title: 'Score Fairly & Share Results',
              body: 'Reviewers grade each goal transparently. Approved solutions become a public case study honoring every contributor.',
            },
          ].map((item) => (
            <div key={item.num} className="bg-[var(--bg-surface)] p-6 space-y-2.5">
              <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                {item.num}
              </span>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AudienceAndWorkspaceSections() {
  return (
    <>
      <section className="bg-[var(--bg-surface)] py-12 sm:py-16">
        <div className="synergia-container grid gap-6 lg:grid-cols-2">
          <Card className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>For Builders &amp; Contributors</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                Use your skills on meaningful work and keep permanent credit
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Share the hours you have available, see why a project fits you in plain English,
                chat with organizations directly, and build a verified record of what you helped
                ship.
              </p>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                {[
                  'Clear explanations for why each project matches your skills',
                  'Live status updates from application to active team workspace',
                  'Download your account data or update privacy controls anytime',
                ].map((text) => (
                  <li key={text} className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--success)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Button asChild variant="outline">
                <Link to="/register">Join as a builder</Link>
              </Button>
            </div>
          </Card>

          <Card className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span>For Organizations</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                Turn an overwhelming problem into guided team delivery
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Invite colleagues to help manage projects, publish clear problem briefs with scoring
                checklists, review applicants side by side, and confirm finished work publicly.
              </p>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                {[
                  'Accepting an applicant opens their team workspace automatically',
                  'Optional blind review keeps scoring fair and focused on quality',
                  'Share stipends or grants directly with zero platform fees',
                ].map((text) => (
                  <li key={text} className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--success)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Button asChild variant="outline">
                <Link to="/for-organizations">See how organizations use it</Link>
              </Button>
            </div>
          </Card>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="synergia-container grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-medium text-[var(--accent)]">Workspaces &amp; Reviews</p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              No scattered emails or lost spreadsheets
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Everything from the first task checklist to the final review score stays connected
              inside one calm team workspace.
            </p>
            <div className="pt-2 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <FolderGit2
                  className="h-4 w-4 mt-1 text-[var(--accent)] shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    Easy Versioned Submissions
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Share your first finished draft, read clear feedback if anything needs fixing,
                    and submit an updated version cleanly.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ClipboardCheck
                  className="h-4 w-4 mt-1 text-[var(--accent)] shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    Transparent Goal-by-Goal Scoring
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Reviewers grade each goal listed in the brief so teams always understand how the
                    final score was calculated.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-2">
              {[
                {
                  title: 'Checklists & Visual Task Board',
                  detail:
                    'View work as a simple list or move cards across To Do, In Progress, Review, and Done.',
                },
                {
                  title: 'Shared Decision Log',
                  detail:
                    'Write down key team choices and why they were made so everyone stays on the same page.',
                },
                {
                  title: 'Safe File Sharing',
                  detail:
                    'Upload PDFs, images, spreadsheets, and notes into one library visible only to your team.',
                },
                {
                  title: 'Fair Blind Reviews',
                  detail:
                    'When turned on, reviewers focus strictly on the submitted work without seeing team names.',
                },
              ].map((panel) => (
                <div key={panel.title} className="bg-[var(--bg-canvas)] p-5 space-y-1.5">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {panel.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {panel.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
