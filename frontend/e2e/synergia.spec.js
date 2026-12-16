import { test, expect } from '@playwright/test';
import { Buffer } from 'node:buffer';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

test.describe('SYNERGIA End-to-End Journeys', () => {
  test('Journey 1 & 11: Public discovery, navigation, and 360px responsive layout', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Where challenges meet builders/i })
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Browse Open Challenges' }).first()
    ).toBeVisible();

    // Navigate to Challenges and search (verifying Showcase label on seeded showcase challenge)
    await page.getByRole('link', { name: 'Browse Open Challenges' }).first().click();
    await expect(page.getByRole('heading', { name: 'Challenge Directory' })).toBeVisible();
    await page.getByLabel('Search challenges').fill('Shelter');
    await expect(page).toHaveURL(/q=Shelter/);
    await expect(page.getByRole('link', { name: /Shelter Intake/i }).first()).toBeVisible();
    await expect(page.getByText('Showcase').first()).toBeVisible();

    await page
      .getByRole('link', { name: /Shelter Intake/i })
      .first()
      .click();
    await expect(page.getByText(/Evaluation Rubric/i)).toBeVisible();
    await expect(page.getByText(/100% Weighted/i)).toBeVisible();

    // Check Impact Registry & Solution Detail (seeded showcase solutions clearly marked)
    await page.goto('/solutions');
    await expect(page.getByRole('heading', { name: 'Public Impact Registry' })).toBeVisible();
    await expect(page.getByText('Illustrative Solution').first()).toBeVisible();
    await page
      .getByRole('link', { name: /Case study/i })
      .first()
      .click();
    await expect(page.getByText(/Measurable Impact Metrics/i)).toBeVisible();

    // Check Info routes
    await page.goto('/how-it-works');
    await expect(page.getByRole('heading', { name: 'How SYNERGIA Works' })).toBeVisible();
    await page.goto('/trust-and-safety');
    await expect(page.getByRole('heading', { name: /Trust, Safety/i })).toBeVisible();

    // Journey 10 public outcome discovery + Journey 11 theme toggle & 360px layout
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: /Switch to light theme/i }).click();

    await page.setViewportSize({ width: 360, height: 780 });
    for (const route of ['/', '/challenges', '/solutions']) {
      await page.goto(route);
      await expect(page.locator('h1').first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 4
      );
      expect(overflow, `Horizontal overflow at 360px on ${route}`).toBe(false);
    }

    // Unauthenticated route protection & 404 check
    await page.goto('/nonexistent-route-check');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page).toHaveTitle(/Page Not Found — SYNERGIA/);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
    expect(errors).toEqual([]);
  });

  test('Journey 2: Registration, 8 recovery codes, profile update, and recovery code password reset', async ({
    page,
  }) => {
    const tag = uid();
    const email = `e2e-builder-${tag}@synergia.test`;

    await page.goto('/register');
    await page.getByLabel('Display name').fill(`Builder ${tag}`);
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel(/Password/).fill('E2ePassword123!');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(
      page.getByRole('heading', { name: /Save Your 8 One-Time Recovery Codes/i })
    ).toBeVisible();
    const codeText = await page.locator('.font-mono div').first().innerText();
    expect(codeText).toMatch(/^[A-Z0-9]{5}-[A-Z0-9]{5}$/);

    await page.getByRole('button', { name: /Continue to Profile Setup/i }).click();
    await expect(page.getByRole('heading', { name: /Builder Profile & Skills/i })).toBeVisible();

    await page.getByLabel('Headline').fill('E2E Full-Stack Contributor');
    await page.getByRole('button', { name: 'Save Profile Changes' }).click();
    await expect(page.getByText('Profile updated')).toBeVisible();

    // Sign out and recover via single-use code
    await page.getByRole('button', { name: 'Open account menu' }).click();
    await page.getByRole('menuitem', { name: /Sign out/i }).click();
    await page.goto('/recover');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Single-use recovery code').fill(codeText);
    await page.getByLabel(/New password/).fill('RecoveredPass123!');
    await page.getByRole('button', { name: /Reset password/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('Journey 3 through 9: Org, Challenge, App Triage, Workspace Plan/Files, Evaluation, Solution & Isolation', async ({
    browser,
  }) => {
    const tag = uid();
    const orgSlug = `org-${tag}`;
    const orgContext = await browser.newContext();
    const builderContext = await browser.newContext();
    const evalContext = await browser.newContext();
    const outsiderContext = await browser.newContext();

    const orgPage = await orgContext.newPage();
    const builderPage = await builderContext.newPage();
    const evalPage = await evalContext.newPage();
    const outsiderPage = await outsiderContext.newPage();

    // Register Publisher, Builder, Evaluator, Outsider
    const registerViaUi = async (p, name, prefix) => {
      const em = `${prefix}-${tag}@synergia.test`;
      await p.goto('/register');
      await p.getByLabel('Display name').fill(name);
      await p.getByLabel('Email address').fill(em);
      await p.getByLabel(/Password/).fill('E2ePassword123!');
      await p.getByRole('checkbox').check();
      await p.getByRole('button', { name: 'Create account' }).click();
      await expect(
        p.getByRole('heading', { name: /Save Your 8 One-Time Recovery Codes/i })
      ).toBeVisible();
      await p.getByRole('button', { name: /Continue to Profile Setup/i }).click();
      return em;
    };

    await registerViaUi(orgPage, `Publisher ${tag}`, 'pub');
    await registerViaUi(builderPage, `LeadBuilder ${tag}`, 'bld');
    const evalEmail = await registerViaUi(evalPage, `Evaluator ${tag}`, 'evl');
    await registerViaUi(outsiderPage, `Outsider ${tag}`, 'out');

    // Journey 3: Create Organization & Challenge
    await orgPage.goto('/organizations/new');
    await orgPage.getByLabel(/Organization Name/i).fill(`Civic Lab ${tag}`);
    await orgPage.getByLabel(/URL Slug/i).fill(orgSlug);
    await orgPage
      .getByLabel(/Description/i)
      .fill('End-to-end validation organization building civic software.');
    await orgPage.getByRole('button', { name: 'Create Organization Console' }).click();
    await expect(
      orgPage.getByRole('heading', { name: new RegExp(`Civic Lab ${tag}`) })
    ).toBeVisible();

    await orgPage.getByRole('link', { name: 'Publish New Challenge' }).click();
    const chTitle = `E2E River Alert ${tag}`;
    await orgPage.getByLabel(/Challenge Title/i).fill(chTitle);
    await orgPage
      .getByLabel(/One-Paragraph Summary/i)
      .fill('Build a lightweight river stage alert receiver for flood zones.');
    await orgPage
      .getByLabel(/Detailed Problem Statement/i)
      .fill('Rural river gauges frequently lose cell backhaul during storm surges.');
    await orgPage
      .getByLabel(/Desired Outcome/i)
      .fill('Offline alert dashboard with deterministic sync.');
    await orgPage
      .getByLabel(/Expected Deliverables/i)
      .fill('Working web client and validation report.');
    await orgPage.getByRole('button', { name: 'Create Challenge Draft' }).click();
    await expect(orgPage.getByRole('heading', { name: 'Edit Challenge' })).toBeVisible();

    await orgPage.getByRole('button', { name: 'Publish Live' }).click();
    await orgPage.getByRole('button', { name: 'Confirm Status Change' }).click();
    await expect(orgPage.getByText('Open').first()).toBeVisible();

    // Journey 4: Builder discovers challenge & applies -> Org shortlists, asks clarification, Builder replies, Org accepts
    await builderPage.goto('/challenges');
    await builderPage.getByLabel('Search challenges').fill(chTitle);
    await expect(builderPage).toHaveURL(/q=/);
    await builderPage.getByRole('link', { name: chTitle, exact: true }).click();
    await builderPage.getByRole('button', { name: 'Apply to Challenge' }).click();
    await builderPage
      .getByLabel(/Motivation/i)
      .fill('I build resilient Java/React offline sensor tools for municipalities.');
    await builderPage
      .getByLabel(/Proposed Contribution/i)
      .fill('Offline telemetry ingest and alert dashboard.');
    await builderPage.getByRole('button', { name: 'Submit Application' }).click();
    await expect(builderPage.getByText('Application submitted')).toBeVisible();

    await orgPage.goto(`/org/${orgSlug}`);
    await orgPage.getByRole('link', { name: 'Applications' }).first().click();
    await orgPage.getByRole('button', { name: 'Shortlist', exact: true }).first().click();
    await orgPage.getByRole('button', { name: 'Ask Clarification' }).first().click();
    await orgPage.getByLabel('Question').fill('Can your team cover automated alert tests?');
    await orgPage.getByRole('button', { name: 'Send Question' }).click();

    await builderPage.goto('/applications');
    await builderPage
      .getByPlaceholder(/clarification response/i)
      .fill('Yes, full unit and integration coverage included.');
    await builderPage.getByRole('button', { name: 'Send Clarification Response' }).click();
    await expect(builderPage.getByText(/Yes, full unit/i)).toBeVisible();

    await orgPage.reload();
    await orgPage.getByRole('button', { name: 'Accept', exact: true }).first().click();
    await orgPage.getByLabel(/New Team Name/i).fill(`River Team ${tag}`);
    await orgPage.getByRole('button', { name: 'Confirm Acceptance' }).click();
    await expect(orgPage.getByRole('link', { name: 'Open Workspace' })).toBeVisible();

    // Builder enters Workspace
    await builderPage.goto('/workspaces');
    await builderPage
      .getByRole('link', { name: /Open Workspace/i })
      .first()
      .click();
    const wsUrl = builderPage.url();
    const wsId = wsUrl.split('/workspaces/')[1].split('?')[0];

    // Journey 9: Outsider is blocked from private workspace
    await outsiderPage.goto(`/workspaces/${wsId}`);
    await expect(
      outsiderPage.getByRole('heading', { name: /Workspace access restricted/i })
    ).toBeVisible();

    // Journey 5: Milestones, Tasks (List + Kanban), Discussion, Research, ADR Decisions
    await builderPage.getByRole('tab', { name: /Plan & Tasks/i }).click();
    await builderPage.getByLabel('New Milestone Title').fill('M1 Core Receiver');
    await builderPage.getByRole('button', { name: 'Add' }).first().click();
    await expect(builderPage.getByRole('heading', { name: 'M1 Core Receiver' })).toBeVisible();

    await builderPage.getByLabel('New Task').fill('Build alert table UI');
    await builderPage.getByRole('button', { name: 'Add' }).nth(1).click();
    await expect(builderPage.getByText('Build alert table UI').first()).toBeVisible();

    await builderPage.getByRole('button', { name: 'Board' }).click();
    await expect(builderPage.getByText('To Do').first()).toBeVisible();

    await builderPage.getByRole('tab', { name: 'Discussion' }).click();
    await builderPage.getByLabel(/Post message/i).fill('Kickoff complete, moving to build.');
    await builderPage.getByRole('button', { name: 'Post Message' }).click();
    await expect(builderPage.getByText('Kickoff complete, moving to build.').first()).toBeVisible();

    await builderPage.getByRole('tab', { name: 'Decisions' }).click();
    await builderPage.getByLabel(/ADR Title/i).fill('ADR-001: Local Cache');
    await builderPage.getByLabel(/Context/i).fill('Need offline read reliability.');
    await builderPage
      .getByLabel(/Chosen Decision/i)
      .fill('Store immutable snapshots in IndexedDB.');
    await builderPage.getByRole('button', { name: 'Record ADR' }).click();
    await expect(builderPage.getByRole('heading', { name: 'ADR-001: Local Cache' })).toBeVisible();

    // Journey 6: Valid PDF attachment upload
    await builderPage.getByRole('tab', { name: 'Files' }).click();
    await builderPage.getByLabel('Choose workspace attachment file').setInputFiles({
      name: 'pilot-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n%E2E test PDF\n%%EOF'),
    });
    await builderPage.getByRole('button', { name: 'Upload File' }).click();
    await expect(builderPage.getByText('pilot-notes.pdf').first()).toBeVisible();

    // Journey 7: Deliverable v1 -> Evaluator assigned & scores -> Org finalizes ACCEPTED
    await builderPage.getByRole('tab', { name: 'Deliverables' }).click();
    await builderPage.getByLabel(/Submission Title/i).fill('River Alert Release v1');
    await builderPage
      .getByLabel(/Release Summary/i)
      .fill('Complete working prototype with offline alert queue.');
    await builderPage.getByRole('button', { name: 'Submit Deliverable Version' }).click();
    await expect(builderPage.getByText('Version 1').first()).toBeVisible();

    await orgPage.goto(`/workspaces/${wsId}?tab=evaluation`);
    await orgPage.getByPlaceholder('Evaluator email or username').fill(evalEmail);
    await orgPage.getByRole('button', { name: 'Assign Evaluator' }).click();
    await expect(orgPage.getByText(new RegExp(`Evaluator ${tag}`, 'i')).first()).toBeVisible();

    await evalPage.goto(`/workspaces/${wsId}?tab=evaluation`);
    await evalPage
      .getByLabel(/Overall Evaluation Feedback/i)
      .fill('Well-tested deliverable matching every rubric criterion.');
    await evalPage.getByRole('button', { name: 'Submit Rubric Score' }).click();
    await expect(evalPage.getByText('Evaluation recorded').first()).toBeVisible();

    await orgPage.reload();
    await orgPage.getByRole('button', { name: 'Finalize Submission Outcome' }).click();
    await orgPage.getByRole('button', { name: 'Confirm Finalization' }).click();
    await expect(orgPage.getByText('Submission finalized').first()).toBeVisible();

    // Journey 8: Graduate to Solution & Confirm
    await builderPage.getByRole('tab', { name: /Impact & Solution/i }).click();
    await builderPage.getByLabel(/Case Study Title/i).fill(`River Alert Verified Solution ${tag}`);
    await builderPage
      .getByLabel(/Outcome Summary/i)
      .fill('Delivered field-ready offline alert receiver with zero message drop.');
    await builderPage.getByRole('button', { name: 'Publish Solution' }).click();
    await expect(
      builderPage.getByRole('heading', { name: new RegExp(`River Alert Verified Solution ${tag}`) })
    ).toBeVisible();

    await orgPage.goto(`/workspaces/${wsId}?tab=impact`);
    await orgPage.getByRole('button', { name: /Confirm Solution/i }).click();
    await orgPage.getByRole('dialog').getByRole('button', { name: 'Confirm Solution' }).click();
    await expect(orgPage.getByText('Publisher Confirmed').first()).toBeVisible();

    // Journey 10 (Public visitor): Verified graduated real solution appears in Public Impact Registry WITHOUT showcase label
    const visitorContext = await browser.newContext();
    const visitorPage = await visitorContext.newPage();
    await visitorPage.goto('/solutions');
    await visitorPage
      .getByLabel('Search published solutions')
      .fill(`River Alert Verified Solution ${tag}`);
    await visitorPage
      .getByRole('link', { name: `River Alert Verified Solution ${tag}`, exact: true })
      .click();
    await expect(visitorPage.getByText('Publisher Confirmed').first()).toBeVisible();
    await expect(visitorPage.getByText('Illustrative Solution')).toHaveCount(0);
    await expect(
      visitorPage.getByText(/Delivered field-ready offline alert receiver with zero message drop/i)
    ).toBeVisible();

    await visitorContext.close();
    await orgContext.close();
    await builderContext.close();
    await evalContext.close();
    await outsiderContext.close();
  });

  test('Journey 10: Dev Moderator & Admin moderation queue flow', async ({ page }) => {
    await page.goto('/login');
    await page.getByText('Moderator (Rohan)').click();
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await page.getByRole('link', { name: 'Moderation' }).click();
    await expect(
      page.getByRole('heading', { name: /Moderation & Platform Console/i })
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pending Review Challenges' })).toBeVisible();
    // Moderator role must not see Platform Admin-only Audit Logs tab
    await expect(page.getByRole('tab', { name: 'Audit Logs' })).toHaveCount(0);
  });
});
