# SYNERGIA — Zero-Cost Full-Stack Product Build Prompt

> **Product:** SYNERGIA  
> **Tagline:** People working together on problems that matter.  
> **Product category:** Real-world challenge discovery, team formation, and solution delivery platform.  
> **Frontend:** React + JavaScript + Vite  
> **Backend:** Spring Boot + Java (Eclipse Temurin JDK 25 LTS) + Maven  
> **Primary objective:** Build a complete, production-minded platform that connects organizations with people who can collaboratively solve real problems and tracks the journey from challenge publication to a validated outcome.  
> **Cost constraint:** The application must be buildable, runnable, testable, and demonstrable at **$0 software/service cost** using open-source tools, local infrastructure, and optional free-tier hosting only. Selected hosted services: Vercel Hobby (personal/non-commercial frontend demo), Render Free (Spring Boot API and Redis-compatible Key Value), Neon Free (PostgreSQL), Cloudflare R2 (file storage), and Resend Free (transactional email when a verified sender domain is available).

---

## 0. Instructions to the AI engineering agent

Act as a senior product engineer, software architect, UX designer, security engineer, and QA engineer. Design and implement **SYNERGIA** as a complete, working full-stack application—not a static prototype, visual mockup, or collection of disconnected CRUD screens.

Work directly in the project repository. First inspect the existing repository, identify its current structure and conventions, and preserve any useful working code. Do not overwrite working features without a reason. If the repository is empty, establish the project structure described below.

### Non-negotiable implementation rules

1. **Build working functionality.** Every visible button, form, filter, menu, tab, upload, and primary navigation item must do what its label promises. Do not leave placeholder buttons, fake charts, dead links, or decorative controls.
2. **Use real persistence.** Persist application data in PostgreSQL through the Spring Boot backend. Do not use browser local storage as the primary database or hardcode demo records into production screens.
3. **Connect the frontend to the backend.** All domain data must flow through documented API endpoints. Do not simulate successful API calls in the UI.
4. **Enforce authorization on the server.** Hiding a button in React is not security. Every protected API must validate the authenticated user, role, tenant/organization scope, and resource ownership or membership.
5. **Be honest about incomplete integrations.** If an external service is not configured, show a clear setup state. Never pretend that an email, payment, GitHub sync, file upload, or notification was successfully delivered when it was not.
6. **Do not over-engineer the first release.** Begin with a well-structured modular monolith. Keep module boundaries clear so services can be extracted later if usage justifies it.
7. **Prioritize accessibility, reliability, maintainability, and performance over visual gimmicks.**
8. **Do not stop after generating a plan.** Implement the application, run it, test it, fix issues, and document how to operate it.
9. When a requirement is ambiguous, choose the safest sensible default, document the assumption, and continue instead of blocking on unnecessary questions.
10. Do not claim a feature is complete unless its backend, frontend, validation, authorization, error states, and tests are implemented.

### Required delivery

At completion, provide:

- A working React frontend and Spring Boot backend.
- Database migrations and seed/demo data suitable for local development.
- A Docker Compose configuration for local PostgreSQL, Valkey (Redis-compatible), and Mailpit development services.
- `.env.example` files with descriptions and safe placeholders (never real secrets).
- API documentation using OpenAPI/Swagger.
- Automated tests for critical business rules and user journeys.
- A README with setup, configuration, run, test, build, and deployment instructions.
- A concise implementation report listing completed features, known limitations, and required external credentials (the local MVP must require none).
- A cost inventory identifying every dependency and confirming that no paid service is required. List any optional free-tier limits and their failure behaviour.

---

# 1. Product vision

SYNERGIA is a **problem-to-solution ecosystem**. Organizations, institutions, nonprofits, startups, and individuals publish genuine problems they need solved. Builders discover challenges, apply or form teams, collaborate in structured workspaces, submit evidence and prototypes, receive evaluations, and publish completed solutions with measurable outcomes.

SYNERGIA must not feel like a GitHub clone, generic social network, job board, or ordinary project-management tool. Its core object is the **challenge**, not a repository, post, profile, or task.

The product should help answer five questions:

1. What real problem needs solving?
2. Who is best suited to solve it?
3. How will the team organize and deliver a solution?
4. What evidence demonstrates that the solution works?
5. What measurable impact did the solution create?

### Product principles

- **Problems before profiles:** Discovery starts with meaningful challenges, not vanity feeds.
- **Evidence over claims:** Reputation is based on verified work and outcomes, not likes or self-assigned badges.
- **Collaboration with accountability:** Responsibilities, milestones, decisions, and approvals are visible to the relevant team.
- **Real impact over activity:** Track useful outcomes, user validation, and adoption—not only commits or tasks completed.
- **Trust and transparency:** Make ownership, reward terms, evaluation criteria, and participation expectations explicit.
- **Progressive complexity:** New users should understand how to join a challenge within minutes. Advanced tools should appear when needed.

### Primary audiences

1. **Challenge publishers:** Organizations, startups, NGOs, colleges, public-interest groups, and individuals with a problem to solve.
2. **Builders:** Developers, designers, hardware engineers, researchers, analysts, product thinkers, students, and domain experts.
3. **Mentors and evaluators:** People invited to guide teams or assess submissions.
4. **Platform administrators:** Staff responsible for moderation, safety, dispute handling, and platform configuration.

---

# 2. Scope and release strategy

Build a coherent MVP first. Do not attempt to deliver every advanced feature at once.

## 2.1 MVP — required for the first usable release

- Registration, login, logout, secure password change, and account recovery using one-time recovery codes (no email service required).
- Builder profiles with skills, interests, availability, experience, and portfolio links.
- Organization profiles with membership and roles.
- Challenge creation, editing, publishing, archiving, and moderation states.
- Challenge discovery, search, filters, categories, and detail pages.
- Challenge applications and publisher review.
- Team creation, invitations, membership, and role assignment.
- A dedicated workspace for each accepted team/challenge.
- Milestones, tasks, comments, attachments, and progress tracking.
- Research/reference collection and architecture/decision notes.
- Deliverable submission with links and file attachments.
- Evaluation criteria, evaluator scoring, and feedback.
- Proof-of-work records and project outcome summaries.
- Notifications and in-app notification center.
- Basic organization dashboard and builder dashboard.
- Responsive, accessible interface with loading, empty, validation, and failure states.
- Audit records for important actions.

## 2.2 Phase 2 — implement after the MVP is stable

- Skill-based team recommendations and explainable matching scores.
- Public challenge bounties with a transparent reward lifecycle.
- GitHub integration to link repositories and import selected contribution evidence.
- Public solution showcase and solution discovery marketplace.
- Advanced impact analytics and downloadable reports.
- Mentor office hours and structured review sessions.
- Advanced workflow automations and escalation rules.
- Configurable in-app notification preferences. Do not require email delivery.
- Organization custom branding and advanced multi-team administration.

## 2.3 Later / optional capabilities

- Optional integration with a free public API such as GitHub, only when it adds clear value and does not require a paid plan.
- Optional local, deterministic recommendation improvements. Do not call paid AI APIs or require model-provider keys.
- External identity providers and institutional single sign-on.
- Mobile applications.
- Public API and partner integrations.

**Payment processing is out of scope.** Do not add checkout, subscriptions, escrow, payouts, refunds, payment SDKs, or payment-provider credentials. A challenge may describe a reward, but SYNERGIA only records the terms; any payment is handled independently by the organization outside the application. Never create fake payment screens.

---

# 3. Roles, permissions, and tenancy

Implement role-based access control combined with resource-level authorization. A user may have different roles in different organizations or workspaces.

## 3.1 Platform roles

- **USER:** Standard authenticated account.
- **MODERATOR:** Reviews reported content and can restrict content according to moderation policy.
- **PLATFORM_ADMIN:** Manages platform-level settings, users, organizations, categories, and audit views.

## 3.2 Organization roles

- **OWNER:** Full control of organization profile, members, challenges, and settings.
- **ADMIN:** Manages members and challenges, except ownership transfer and destructive owner-only actions.
- **CHALLENGE_MANAGER:** Creates and manages assigned challenges and reviews applications.
- **MEMBER:** Can participate in organization workspaces when invited.

## 3.3 Workspace roles

- **TEAM_LEAD:** Manages workspace, membership requests, assignments, milestones, and submissions.
- **CONTRIBUTOR:** Participates in tasks, discussions, research, and deliverables.
- **MENTOR:** Can access assigned workspaces, leave guidance, and review progress without changing team ownership.
- **EVALUATOR:** Can access the evaluation package and submit scores/feedback during the evaluation window.

## 3.4 Authorization requirements

- Users can edit only their own profile unless granted an administrative permission.
- Organization data is visible according to its visibility setting.
- Organization members can access private organization resources only within their membership scope.
- Only authorized organization roles can create, edit, publish, pause, or close organization challenges.
- Applications are private to the applicant and authorized challenge managers.
- Workspace data is available only to approved workspace members and explicitly assigned reviewers.
- Evaluators cannot change submitted deliverables or team task records.
- A team member cannot grant themselves a higher role.
- Platform administrators' privileged actions must be audited.
- Use deny-by-default authorization. Do not rely on frontend route guards as the only protection.

---

# 4. Core product workflows

Implement these end-to-end workflows. Treat them as the main acceptance journeys.

## 4.1 New builder onboarding

1. Visitor opens the public landing page and explores challenges.
2. Visitor registers with name, email, password, and accepted terms.
3. System validates input and creates the account. Email is used as a login identifier. If Resend is configured, send an email-verification message; otherwise allow local/demo use with a clearly marked unverified email state. Do not make email delivery a prerequisite for local startup.
4. Generate a set of single-use account recovery codes. Show them once with a clear instruction to save them securely; store only hashed versions.
5. User completes their builder profile: headline, biography, location/time zone (optional), skills, interests, availability, experience level, and portfolio links.
6. User sees a personalized dashboard with relevant challenges and profile completion guidance.

Do not require users to provide sensitive personal information that is not necessary for the product.

## 4.2 Organization onboarding and challenge publication

1. A user creates an organization with name, slug, description, organization type, website, and logo.
2. Creator becomes the organization OWNER.
3. Owner invites members and assigns organization roles.
4. Authorized member creates a challenge draft.
5. Challenge form captures the problem statement, context, desired outcome, constraints, deliverables, required skills, category, tags, difficulty, timeline, eligibility, visibility, evaluation criteria, and reward details if applicable.
6. User previews and publishes the challenge.
7. Challenge enters the configured moderation/publication state.
8. Public challenges appear in discovery only when published and approved under the platform's moderation policy.

A challenge should be specific enough that a builder understands the problem, expected outcome, constraints, timeline, and evaluation method before applying.

## 4.3 Discover and apply to a challenge

1. Builder searches and filters published challenges.
2. Builder opens a challenge detail page and sees eligibility, required skills, expected deliverables, timeline, evaluation criteria, publisher information, and reward terms.
3. Builder submits an application with motivation, relevant experience, proposed contribution, availability, and optional portfolio links.
4. Application status becomes SUBMITTED.
5. Authorized challenge manager reviews the application and can shortlist, accept, reject, or request clarification.
6. Applicant receives an in-app notification and can see status and feedback where permitted.
7. On acceptance, the applicant is added to the challenge workspace or receives an invitation to join a team, based on the configured challenge participation model.

Prevent duplicate active applications by the same user to the same challenge unless the previous application has been withdrawn or the challenge explicitly allows resubmission.

## 4.4 Team formation

- A challenge may allow solo participation, publisher-assigned teams, or builder-created teams.
- Team lead can invite registered users by username/email or share a controlled invitation link.
- Invitees can accept or decline.
- Enforce maximum team size and challenge eligibility rules.
- Display each member's role and agreed responsibilities.
- Maintain a membership history for audit and contribution attribution.
- Do not expose private email addresses to other users without consent or a legitimate workflow need.

## 4.5 Workspace collaboration

Each team/challenge combination has a workspace with the following areas:

- **Overview:** Problem statement, team members, status, progress, next milestone, and important dates.
- **Plan:** Milestones, tasks, owners, due dates, status, dependencies, and progress.
- **Discussion:** Threaded or clearly grouped comments, mentions, and activity.
- **Research:** References, URLs, uploaded documents, notes, and source descriptions.
- **Decisions:** Architecture/product decisions with context, alternatives, decision owner, and date.
- **Files:** Workspace attachments with metadata, permissions, and safe download handling.
- **Deliverables:** Versioned submissions with description, links, uploaded files, and evidence.
- **Reviews:** Evaluator feedback, scores, rubric, and decision history.

Use optimistic UI only where safe. Roll back or visibly report failed mutations. Handle concurrent edits and stale data gracefully.

## 4.6 Submission and evaluation

1. Team prepares a submission against the challenge deliverable checklist.
2. Team lead submits a versioned deliverable package before the deadline or requests an extension if the publisher allows it.
3. Submission becomes immutable for the submitted version. A new version may be submitted when resubmission is allowed.
4. Assigned evaluators receive access to the submission package.
5. Evaluators score against published criteria, add written feedback, and optionally request changes.
6. Authorized publisher finalizes the result: accepted, accepted with conditions, needs revision, or not accepted.
7. All status changes and review actions are recorded in an audit trail.

## 4.7 Proof of work and impact report

On completion, create a solution record containing:

- Original challenge and problem statement.
- Team members and their declared roles.
- Milestones completed and dates.
- Deliverables and demonstration links.
- Evidence links and attachments.
- Evaluation result and reviewer feedback, subject to visibility rules.
- User/customer validation notes.
- Impact metrics with units, measurement method, baseline, and evidence.
- Lessons learned and future work.
- Publisher confirmation or verification status.

Do not invent impact metrics. A team may mark a metric as unverified, estimated, or verified by the publisher. Clearly distinguish these states in the UI.

---

# 5. Detailed feature requirements

## 5.1 Public website

Create a polished public experience with:

- Landing page explaining the problem-to-solution model.
- Featured and recently published challenges.
- Challenge categories and discovery entry points.
- How SYNERGIA works for builders and publishers.
- Example completed solutions (seed/demo content must be clearly marked as sample data).
- Trust, safety, and moderation explanation.
- Sign-up and login entry points.
- Responsive navigation and footer.

Avoid generic marketing claims such as “revolutionary” or fabricated statistics. Use concise, concrete product language.

## 5.2 Authentication and account security

- Registration, login, logout, logged-in password change, and account recovery using single-use recovery codes.
- Email verification is supported through the optional Resend integration, but the application must remain usable in local mode when Resend is not configured. Do not require SMS or magic-link services.
- Password hashing using Argon2id where supported by the selected library, or BCrypt with a strong work factor.
- Short-lived access token and securely handled refresh-token strategy.
- Prefer secure, HttpOnly, SameSite cookies for refresh tokens where deployment architecture allows. If using browser storage for access tokens, document the trade-offs and never store long-lived refresh tokens in localStorage.
- Rotate refresh tokens and revoke sessions on logout/password reset.
- Rate-limit login, registration, recovery-code attempts, email-verification requests, and other sensitive endpoints. Use a Redis/Valkey-backed limiter when configured, with a conservative local fallback. Rate limiting must still be enforced by the backend.
- Generic authentication failure messages where needed to reduce account enumeration.
- Validate email format and password strength server-side. Track email-verification status accurately; never label an address as verified unless the verification token has been successfully consumed.
- Never log passwords, tokens, secrets, or sensitive uploaded content.
- Optional multi-factor authentication can be deferred from the MVP.

## 5.3 Builder profiles

Fields:

- Display name and unique username.
- Avatar.
- Headline and biography.
- Skills with proficiency level and optional evidence.
- Areas of interest.
- Preferred roles in a team.
- Availability: available, limited, unavailable (with optional hours/time zone).
- Experience level (self-reported, not treated as verified).
- Portfolio, website, and professional links.
- Completed challenges and public solutions.
- Verified contributions and endorsements with provenance.
- Profile visibility controls.

Users must be able to edit, preview, and control the visibility of profile fields.

## 5.4 Challenge management

Suggested challenge fields:

- `title`, `slug`, `summary`, `problemStatement`, `backgroundContext`.
- `desiredOutcome`, `constraints`, `expectedDeliverables`.
- `category`, `tags`, `requiredSkills`, `difficulty`.
- `publisherOrganizationId` or individual publisher reference.
- `participationMode`: SOLO, TEAM, or EITHER.
- `visibility`: PUBLIC, ORGANIZATION, or INVITE_ONLY.
- `status`: DRAFT, PENDING_REVIEW, PUBLISHED, PAUSED, CLOSED, ARCHIVED, or REJECTED.
- `applicationOpensAt`, `applicationClosesAt`, `startsAt`, `dueAt`.
- `maxParticipants` and optional `maxTeamSize`.
- Eligibility requirements.
- Evaluation rubric and weights.
- Optional reward description, currency, amount, and reward terms.
- Created/updated/published timestamps.

Validate that rubric weights total the required amount (for example, 100%) and that deadlines make sense. Define and test allowed status transitions rather than allowing arbitrary status updates.

## 5.5 Search and discovery

Support:

- Search by challenge title, summary, problem statement, tags, and organization.
- Filters for category, skill, difficulty, participation mode, reward availability, status, and deadline.
- Sorting by newest, deadline, relevance, and supported popularity metric.
- Pagination or cursor-based pagination.
- Shareable query parameters so searches can be bookmarked.
- Useful empty states and clear-filter action.

Use PostgreSQL full-text search or a straightforward indexed search approach for the MVP. Avoid introducing a dedicated search cluster until needed.

## 5.6 Team formation and matching

MVP matching may use an explainable weighted score based on:

- Skill overlap with required skills.
- Complementary roles needed by the team.
- Availability compatibility.
- Stated interests.
- Relevant completed challenges.

Show reasons such as “matches 3 required skills” or “team needs a hardware contributor.” Do not present the score as an objective measure of a person's ability. Users must be able to opt out of recommendations and control relevant profile visibility.

## 5.7 Milestones and tasks

- Create/edit/archive milestones.
- Create tasks with title, description, status, priority, assignee, due date, labels, and milestone.
- Task status: TODO, IN_PROGRESS, BLOCKED, IN_REVIEW, DONE, CANCELLED.
- Add comments and attachments.
- Track task history and assignment changes.
- Prevent unauthorized edits.
- Show list and Kanban views; the list view must remain usable on small screens.
- Show milestone progress derived from task state, not manually fabricated.
- Define how cancelled tasks affect progress and document the rule.

## 5.8 Research and decisions

Research item fields:

- Title, URL or file, summary, source type, author/added by, date added, tags, and notes.
- Validate URLs and avoid server-side fetching of arbitrary URLs unless a secure allowlisted fetch feature is deliberately implemented.

Decision record fields:

- Title, context, decision, alternatives considered, consequences, status, owner, and timestamp.
- Allow superseding a decision while preserving the historical record.

## 5.9 Files and attachments

- Implement a storage adapter abstraction. For local development, store files on a persistent local directory/volume; never store file bytes in PostgreSQL rows by default.
- For hosted deployment, use Cloudflare R2 through its S3-compatible API. Keep local filesystem storage as the default in development. R2 must be configured using environment variables; never hardcode credentials.
- Store metadata and access relationships in PostgreSQL.
- Use short-lived signed upload/download URLs or a secure backend streaming approach.
- Validate file type, size, extension, and content signature where practical.
- Generate safe object keys; never trust user-provided paths or filenames as storage paths.
- Apply authorization checks before issuing upload/download access.
- Prevent public exposure of private workspace attachments.
- Configure file-size limits and allowed MIME types.
- Provide clear upload progress, retry, failure, and removal states.
- Provide `LocalFileStorageAdapter` for local development and `S3CompatibleStorageAdapter` for Cloudflare R2 using the AWS SDK for Java S3 client. Make the adapter switch configurable.
- Render's free web-service filesystem is ephemeral. Never store uploaded files on a hosted Render instance; use configured object storage or disable binary uploads and allow external links only.
- If object storage is not configured, file upload must show a clear disabled/setup state. Do not report a successful upload unless the file was durably stored and verified.

## 5.10 Notifications and activity

- In-app notification center with unread count, read/unread state, and pagination.
- Notifications for application status changes, invitations, mentions, task assignments, milestone updates, submission reviews, and challenge updates.
- WebSocket or Server-Sent Events delivery for live updates; persist notifications so disconnected users do not lose them.
- Activity feed scoped to the relevant challenge/workspace/organization.
- Notification preferences by event category.
- Keep in-app notifications as the reliable source of truth and persist them in PostgreSQL. Add an optional `EmailDeliveryService` adapter using the Resend API for verification, invitations, password-reset notices, and user-enabled transactional notifications. When Resend is not configured or the quota is exhausted, do not fail the core workflow: keep the in-app notification, record the email delivery failure, and show a non-blocking status. Use Mailpit for local email previews.

## 5.11 Evaluations

- Challenge publishers define evaluation criteria before applications or submissions open.
- Each criterion has a name, description, maximum score, and weight.
- Evaluators can submit one evaluation per assigned submission version unless revisions are explicitly requested.
- Validate all scores against criterion limits.
- Keep evaluator comments private until the publisher chooses to release them, where that workflow is supported.
- Aggregate scores only according to a documented rule.
- Prevent unauthorized evaluators from seeing other evaluators' confidential feedback if blind evaluation is enabled.

## 5.12 Reputation and verification

- Reputation is derived from explicit events: verified milestone completion, accepted deliverables, confirmed collaboration, and publisher-confirmed outcomes.
- Show the evidence behind each reputation indicator.
- Never sell reputation or allow arbitrary self-awarded badges.
- Provide a dispute/report route for incorrect attribution.
- Distinguish platform-verified, publisher-confirmed, peer-confirmed, and self-reported evidence.
- Do not rank people solely by quantity of activity.

## 5.13 Moderation and safety

- Report challenge, organization, profile, comment, and solution content.
- Moderation queue with reasons, status, reviewer, notes, and action history.
- Actions: dismiss, request changes, hide content, restrict account, or escalate.
- Provide an appeal/contact route.
- Maintain an audit trail for moderator and administrator actions.
- Apply reasonable rate limits and prevent spam invitations/applications.
- Never expose reports or reporter identity to the reported user unless a defined policy requires it.

---

# 6. UX and visual design direction

## 6.1 Overall aesthetic

Create a premium, restrained, product-led interface. It should feel like a serious modern technology platform—not a generic admin template, gaming dashboard, neon AI landing page, or social-media clone.

**Visual principles:**

- Clean typography and deliberate hierarchy.
- Calm neutral surfaces with one distinctive accent color.
- Generous but controlled whitespace.
- Fine borders, subtle shadows, and consistent radii.
- Strong alignment and predictable spacing.
- Data-dense screens that remain readable.
- Minimal animation used to communicate state changes, not decorate the page.
- Consistent iconography; avoid arbitrary emoji in the product UI.
- Light and dark themes only if both are implemented consistently. Do not ship a broken theme toggle.

Suggested direction:

- Primary surface: warm off-white or deep charcoal depending on selected theme.
- Text: high-contrast neutral shades.
- Accent: restrained electric blue, indigo, or deep violet.
- Status colors: accessible semantic palette for success, warning, danger, and information.
- Font: a high-quality sans-serif such as Inter or system UI. Use a consistent type scale.

Do not use excessive gradients, glassmorphism everywhere, strong glow effects, huge rounded cards, or ornamental 3D graphics. The interface should look intentionally designed and fast.

## 6.2 Key screens

### Public screens

- Landing page.
- Challenge discovery page.
- Challenge detail page.
- Public solution showcase.
- Organization public profile.
- Builder public profile.
- Login, registration, verification, and password reset.

### Authenticated builder screens

- Builder dashboard.
- Edit profile and profile preview.
- My applications.
- My teams/workspaces.
- Challenge recommendations.
- Notifications.
- Account and privacy settings.

### Organization screens

- Organization dashboard.
- Organization profile and settings.
- Member management and invitations.
- Challenge list and challenge editor.
- Challenge application/review pipeline.
- Workspace oversight.
- Evaluator assignment and results.
- Organization analytics.

### Workspace screens

- Workspace overview.
- Milestone/task list and Kanban.
- Discussion/activity.
- Research library.
- Decision log.
- File library.
- Deliverables/submissions.
- Evaluation and feedback.
- Impact report.

### Administration screens

- Platform overview.
- User and organization management.
- Challenge moderation queue.
- Content reports.
- Audit log.
- Platform categories and configuration.

## 6.3 UX quality requirements

- Responsive at 360px mobile width, tablet, laptop, and large desktop.
- Keyboard-accessible navigation, dialogs, forms, and menus.
- Visible focus states and semantic HTML.
- Accessible color contrast and form labels.
- Every page must implement loading, empty, success, validation, and failure states where relevant.
- Destructive actions require clear confirmation and must explain consequences.
- Use toast messages for brief outcomes, not as the only place where important information is shown.
- Preserve form input when a recoverable server error occurs.
- Use skeletons where they improve perceived loading, without shifting the whole layout unnecessarily.
- Use consistent date/time formatting and display the relevant time zone for deadlines.

## 6.4 Suggested navigation model

Public navigation:

- Explore Challenges
- Solutions
- For Organizations
- How It Works
- Sign In / Get Started

Authenticated builder navigation:

- Home
- Discover
- My Workspaces
- Applications
- Portfolio
- Notifications

Organization navigation:

- Overview
- Challenges
- Applications
- Workspaces
- Members
- Insights
- Settings

Keep navigation role-aware without creating separate applications for each role.

---

# 7. Technical architecture

## 7.1 Architecture approach

Use a **modular monolith** for the MVP. Structure the backend around clear domain modules with explicit boundaries. Avoid a microservices architecture unless there is a concrete operational reason.

Suggested high-level structure:

```text
synergia/
├── frontend/
├── backend/
├── infrastructure/
│   ├── docker/
│   └── deployment/
├── docs/
├── .github/workflows/
├── .env.example
└── README.md
```

## 7.2 Frontend stack

Required:

- React with **JavaScript (not TypeScript)**.
- Vite for development and production builds.
- React Router for routing.
- TanStack Query for server-state fetching, caching, invalidation, and mutations.
- React Hook Form + Zod for forms and client-side validation.
- Tailwind CSS + shadcn/ui with Radix UI primitives. Configure shadcn/ui for JavaScript output (`tsx: false`); do not introduce TypeScript files.
- Lucide React for icons.
- Recharts for charts and analytics where charts materially improve comprehension.
- Framer Motion only for purposeful, restrained transitions; respect reduced-motion preferences.
- A small global state library only if needed. Do not duplicate server state into global state.
- A centralized `fetch` or Axios API client. Use JSDoc annotations for important data shapes rather than adding TypeScript.

Frontend engineering requirements:

- Use `.js` and `.jsx` source files. Do not generate `.ts` or `.tsx` files.
- Feature-based folder organization.
- Shared design-system components and consistent design tokens.
- Central API client with authentication handling, request cancellation, and consistent error mapping.
- Route-level authorization UX, while relying on backend authorization for security.
- Document important data shapes with JSDoc and validate external/API data at boundaries where useful.
- Avoid duplicated API calls inside deeply nested components.
- Avoid giant components; extract reusable hooks and domain components.
- Add error boundaries and route-level loading states.
- Use environment variables for API URLs and external public configuration.
- Include ESLint and Prettier with a JavaScript/JSX configuration.

Suggested frontend structure:

```text
frontend/src/
├── app/
│   ├── router/
│   ├── providers/
│   └── query-client/
├── components/
│   ├── ui/
│   ├── layout/
│   └── feedback/
├── features/
│   ├── auth/
│   ├── profile/
│   ├── organizations/
│   ├── challenges/
│   ├── applications/
│   ├── teams/
│   ├── workspaces/
│   ├── milestones/
│   ├── tasks/
│   ├── research/
│   ├── decisions/
│   ├── submissions/
│   ├── evaluations/
│   ├── impact/
│   ├── notifications/
│   └── administration/
├── lib/
│   ├── api/
│   ├── auth/
│   ├── validation/
│   └── utils/
├── hooks/
├── styles/
└── models/             # JSDoc typedefs and runtime schemas; no TypeScript
```

## 7.3 Backend stack

Required:

- Java 25 LTS using **Eclipse Temurin JDK 25** (free OpenJDK distribution).
- The latest stable Spring Boot release that officially supports Java 25; pin the exact version in the build.
- Maven with the Maven Wrapper (`mvnw`).
- Spring Web for REST APIs.
- Spring Security for authentication and authorization.
- Spring Data JPA and Hibernate.
- PostgreSQL using Neon for the optional hosted database.
- Flyway Community Edition for schema migrations.
- Spring Data Redis / Lettuce for the Redis protocol-compatible cache service (Render Key Value currently uses Valkey 8).
- Spring WebSocket with STOMP for workspace events; Server-Sent Events for simpler server-to-client updates.
- Bean Validation for request validation.
- Springdoc OpenAPI for API documentation.
- Spring Boot Actuator and Micrometer for health and application metrics.
- Resend's REST API for optional transactional email. Keep provider integration behind an interface and use Mailpit locally.
- JUnit 5, Mockito, Testcontainers, and REST Assured for backend tests.

Infrastructure rules:

- Cloudflare R2 is the hosted object-storage target and must be accessed through its S3-compatible API using the AWS SDK for Java.
- Use Redis/Valkey for disposable caching, rate limiting, and lightweight ephemeral coordination only. Never store authoritative user data, durable job state, or the only copy of a session in this non-persistent free cache.
- Use PostgreSQL transactional outbox/job tables and Spring scheduling for durable background work. Do not add RabbitMQ or Kafka to the MVP.
- Do not introduce paid AI APIs, paid observability, paid identity services, or paid infrastructure.

## 7.4 Backend module structure

Use package-by-feature, not a single package for all controllers/services/repositories.

```text
backend/src/main/java/.../synergia/
├── SynergiaApplication.java
├── common/
│   ├── config/
│   ├── exception/
│   ├── security/
│   ├── validation/
│   ├── pagination/
│   ├── storage/
│   ├── events/
│   └── audit/
├── auth/
├── user/
├── organization/
├── challenge/
├── application/
├── team/
├── workspace/
├── milestone/
├── task/
├── discussion/
├── research/
├── decision/
├── attachment/
├── submission/
├── evaluation/
├── contribution/
├── impact/
├── notification/
├── moderation/
└── administration/
```

Each feature module should have clearly separated API/controller, application/service, domain/model, and persistence responsibilities where appropriate. Keep business rules out of controllers and avoid an anemic service layer that only forwards method calls.


## 7.5 Mandatory zero-cost technology policy

The owner selected the technology stack below. Treat it as the default implementation contract. Do not silently replace a selected product or introduce paid dependencies. Where a hosted free tier has limitations, the application must continue to work locally and degrade gracefully.

### Approved selected stack

| Layer | Required selection | Cost and implementation rule |
|---|---|---|
| Frontend language/framework | React + JavaScript + Vite | Use `.js`/`.jsx`; no TypeScript. Open-source dependencies only. |
| Frontend UI | Tailwind CSS + shadcn/ui + Radix UI primitives | Configure shadcn/ui in JavaScript mode (`tsx: false`). Do not buy a premium component kit. |
| Frontend utilities | React Router, TanStack Query, React Hook Form, Zod, Lucide React, Recharts | Use free/open-source packages. |
| Backend language/runtime | Java 25 LTS + Eclipse Temurin JDK 25 | No Oracle JDK subscription or commercial support required. |
| Backend framework | Latest stable Spring Boot compatible with Java 25; Spring Security, Spring Web, Spring Data JPA | Pin a supported version; use open-source dependencies. |
| Build | Maven Wrapper | Build locally and in CI without a paid build tool. |
| Authentication | Spring Security + short-lived JWT access token + rotating refresh-token/session strategy | Store refresh/session state safely in PostgreSQL; use HttpOnly Secure cookies where the same-origin proxy allows it. |
| Database | PostgreSQL | Local PostgreSQL for development; Neon Free for hosted demo. |
| Migrations | Flyway Community Edition | Do not use paid Teams features. |
| File storage | Cloudflare R2 using its S3-compatible API | 10 GB-month Standard storage, 1 million Class A operations, 10 million Class B operations, and no egress charge under the published free tier; verify current quotas before deployment. |
| Caching | Redis protocol through Render Key Value / Valkey 8 | Free instance is 25 MB and in-memory only. Use only for disposable cache/rate-limit data. Local development uses Valkey through Docker Compose. |
| Search | PostgreSQL Full-Text Search, `pg_trgm` where useful, and ordinary indexes | No hosted search cluster in MVP. |
| Background work | Spring `@Scheduled`, bounded executor, PostgreSQL transactional outbox/job table | Durable job state belongs in PostgreSQL. Free Render services sleep; jobs must resume/retry on startup and while service is active. |
| Real-time | Spring WebSocket + STOMP and SSE, with polling/reconnect fallback | No paid real-time provider. WebSocket authentication must use a short-lived ticket or authenticated STOMP CONNECT frame. |
| Email | Resend API Free, with Mailpit for local development | Published free allowance: 3,000 emails/month and 100/day. Resend sender-domain verification requires control of DNS for a domain; never require buying a domain. If no domain is available, keep email disabled and in-app notifications fully functional. |
| Monitoring | Spring Boot Actuator + Micrometer | Expose only necessary, secured health/metrics endpoints. Do not add paid monitoring. |
| Testing | JUnit 5, Mockito, Testcontainers, REST Assured, Vitest, React Testing Library, Playwright | Free/open-source tooling. Use PostgreSQL and Valkey containers for integration tests where appropriate. |
| CI/CD | GitHub Actions | Stay within the account's free allowance; local build/test commands must always work. |
| Containers | Docker Engine + Docker Compose | Free local container workflow; do not require Kubernetes. |
| Frontend hosting | Vercel Hobby | Personal/non-commercial demo only. Hobby terms restrict usage to personal/non-commercial projects. For commercial use, do not deploy on Hobby; choose a suitable plan or move to a commercial-permitted host. |
| Backend hosting | Render Free Web Service using a Dockerfile | 512 MB RAM; 750 free instance-hours/workspace/month; sleeps after 15 minutes idle and may take about a minute to wake. Ephemeral filesystem; no persistent disk or free background workers/cron jobs. |
| Hosted database | Neon Free PostgreSQL | Current published Free plan: 1 GB storage/project and 100 CU-hours/project/month; check quotas and network-transfer limits in the Neon dashboard before deployment. |

**Important Redis compatibility note:** Render documents that newly created Key Value instances run Valkey 8, a Redis-compatible fork. The application should use the standard Redis protocol and Spring Data Redis/Lettuce client. Use Valkey 8 locally for parity. Do not assume the hosted service is the Redis Ltd. server. Valkey is open source; Redis 8 has multiple licensing options, including AGPLv3, RSALv2, and SSPLv1, so do not copy Redis server binaries into the product without reviewing the selected license.

### Zero-cost local development (must always work)

The entire application must run locally without creating cloud accounts, adding payment cards, or entering external API keys:

1. Docker Compose starts PostgreSQL, Valkey, and Mailpit. The frontend and backend may run on the host for faster development.
2. React runs using Vite and calls the Spring Boot API.
3. Spring Boot connects to local PostgreSQL and local Valkey.
4. Attachments use a persistent local directory outside the source tree. Cloudflare R2 is optional and selected through a storage-adapter setting.
5. Email previews are captured by Mailpit. Resend is disabled unless `RESEND_API_KEY` and a verified sender address/domain are configured.
6. Notifications are always persisted in PostgreSQL and shown in-app, regardless of email configuration.
7. Account recovery codes work without an email provider.
8. Seed data and demo accounts are local-development only.
9. Generate at least eight single-use recovery codes during registration; display them once, allow secure download/copy, store only salted hashes, and invalidate each code after successful use.

Provide setup scripts and documentation for Windows PowerShell and macOS/Linux. A fresh developer must be able to run the core application with no paid account, cloud credential, API key, or credit card.

### Optional free-tier demo deployment

This is a preview/demo deployment, not a production availability guarantee. Keep a local deployment path that works even if any provider changes its free plan.

| Component | Selected service | Current free-tier constraints and required handling |
|---|---|---|
| React frontend | Vercel Hobby | Free for personal/non-commercial use only. Use a free `*.vercel.app` subdomain. Configure SPA fallback and `/api/*` rewrite/proxy to Render. Do not use Hobby for a commercial SYNERGIA service. |
| Spring Boot API | Render Free Web Service | Deploy using a Dockerfile. 512 MB RAM and 750 free instance-hours/workspace/month; spins down after 15 idle minutes, wakes in about a minute, may restart at any time, and has ephemeral filesystem. Never store uploads or authoritative files on its local disk. |
| PostgreSQL | Neon Free | Use the Neon-hosted PostgreSQL connection string, preferably pooled endpoint for application traffic. Keep the HikariCP pool small. Published free quota includes 1 GB storage and 100 CU-hours per project/month; check live quota before use. |
| Object storage | Cloudflare R2 Standard | Free allowance currently includes 10 GB-month storage, 1 million Class A requests, 10 million Class B requests, and free egress. Keep objects private by default; use short-lived presigned URLs. Disable uploads or show a quota warning when configured limits are reached. |
| Cache | Render Free Key Value | 25 MB RAM, 50 connections, Redis-protocol compatible, currently Valkey 8. It is in-memory only and may lose all data on restart or maintenance. Cache loss must never affect correctness. |
| Transactional email | Resend Free | 3,000 emails/month and 100/day. Requires a verified sender domain for normal sending; use only if the owner already controls a domain. Never buy a domain or upgrade a plan as part of setup. If unavailable, use in-app notifications only. |
| CI/CD | GitHub Actions | Use included free minutes/runner allowances for the account/repository. Avoid unnecessary workflows and large artifact retention. |

Vercel SPA configuration must route API requests before the catch-all route to `index.html`. The browser should call same-origin `/api/*`; Vercel rewrites those requests to the Render API. This reduces cross-site cookie problems for REST authentication. Configure WebSocket connections directly to the Render endpoint using a short-lived authenticated WebSocket ticket or STOMP CONNECT authentication. Never expose Actuator management endpoints through the public Vercel rewrite.

For Render's free service, design for cold starts: show a non-blocking API wake-up state, use reasonable client timeouts/retries with backoff, and avoid aggressive polling. Free Render services may sleep; scheduled tasks do not run while the service is asleep. Process PostgreSQL outbox jobs on startup and periodically while awake, use idempotency, and do not promise exact-time execution on the free tier.

### Strict billing and usage guardrails

- Never choose a paid plan, paid add-on, paid region, premium template, or usage-based service for the owner.
- Never enable automatic upgrades or paid overages. Do not silently switch provider plans when a free quota is reached.
- Never request or store payment-card details for SYNERGIA infrastructure.
- If a provider requires a payment card or billing-enabled account, the provider must remain optional; local mode must continue to function.
- Configure usage alerts where available and manually monitor free-tier usage. Do not assume quota limits automatically stop every form of billing.
- Keep file upload size, image size, database retention, log retention, polling frequency, and API pagination conservative.
- Disable nonessential telemetry and external analytics by default.
- No paid AI/LLM API, SMS provider, payment processor, map API, stock asset library, or proprietary analytics service may be required.
- Implement team matching using a transparent deterministic algorithm in Java. Do not call an AI API.
- Keep bounties informational and off-platform; no payment checkout, escrow, or payout flows.
- Document that third-party free tiers can change. Before deployment, re-check official provider limits and keep the entire app runnable locally.

### Official provider references (verify again before deployment)

- Vercel Hobby terms and limits: https://vercel.com/docs/plans/hobby and https://vercel.com/legal/terms
- Vite deployment on Vercel: https://vercel.com/docs/frameworks/frontend/vite
- Render free services: https://render.com/docs/free
- Render Java hosting: https://render.com/hosting/java
- Render Key Value: https://render.com/docs/key-value
- Neon free plan: https://neon.com/blog/neon-free-plan-1-gb-per-project
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Resend pricing: https://resend.com/pricing
- Resend domain verification: https://resend.com/docs/send-with-phoenix
- Eclipse Temurin JDK 25: https://adoptium.net/temurin/
- Redis licensing: https://redis.io/legal/licenses/

## 7.6 API conventions

- REST API under `/api/v1`.
- JSON request/response bodies.
- Consistent pagination, sorting, and filter conventions.
- DTOs at API boundaries; do not expose JPA entities directly.
- Bean Validation on inputs.
- Consistent error format using `ProblemDetail` or an equivalent documented error schema.
- Correct HTTP status codes.
- Idempotency keys for operations that may be retried and could create duplicate side effects, where applicable.
- Optimistic locking/version fields for concurrently edited resources where necessary.
- Use transactions around multi-entity business operations.
- Add rate limits to sensitive and abuse-prone endpoints.
- Document all public API endpoints in OpenAPI.

Example error response shape:

```json
{
  "type": "https://synergia.example/errors/validation",
  "title": "Validation failed",
  "status": 400,
  "detail": "One or more fields are invalid.",
  "instance": "/api/v1/challenges",
  "code": "VALIDATION_ERROR",
  "fieldErrors": [
    {
      "field": "title",
      "message": "Title is required."
    }
  ],
  "traceId": "safe-correlation-id"
}
```

Do not return stack traces, internal SQL, secrets, or implementation details to clients.

---

# 8. Data model proposal

Design a normalized relational schema. The list below is a starting point, not a requirement to create one table per bullet if a better design is justified. Use UUID identifiers (or another consistent non-guessable ID strategy), timestamps, appropriate indexes, foreign keys, uniqueness constraints, and explicit deletion/retention policies.

Core entities:

1. **users** — account identity, normalized email login identifier, password hash, status, created/updated timestamps.
2. **user_profiles** — username, display name, biography, avatar reference, headline, visibility, time zone, availability.
3. **skills** — canonical skill taxonomy.
4. **user_skills** — user/skill relationship, proficiency, optional evidence and years of experience.
5. **user_interests** — interest taxonomy and user relationships.
6. **organizations** — name, slug, description, website, logo, type, visibility, verification state.
7. **organization_members** — organization, user, role, invitation state, joined/removed timestamps.
8. **challenges** — publisher, title, problem statement, desired outcome, constraints, deliverables, status, visibility, dates, participation rules, reward metadata.
9. **challenge_categories** and **challenge_tags** — taxonomy and tag relationships.
10. **challenge_required_skills** — challenge/skill relationship and importance.
11. **evaluation_criteria** — challenge-specific rubric and weights.
12. **challenge_applications** — applicant, challenge, application content, status, reviewer, review note, timestamps.
13. **teams** — challenge, team name, description, lead, status, created timestamp.
14. **team_members** — team/user relationship, role, invitation status, responsibilities, membership history.
15. **workspaces** — challenge/team relationship, workspace status and settings.
16. **milestones** — workspace, title, description, due date, status, sort order.
17. **tasks** — workspace/milestone, title, description, status, priority, assignee, due date, version.
18. **task_comments** — author, task, content, timestamps.
19. **research_items** — workspace, title, summary, URL/file reference, source type, tags, author.
20. **decision_records** — workspace, context, decision, alternatives, consequences, owner, superseded reference.
21. **attachments** — storage key, safe display filename, MIME type, size, uploader, owner resource, visibility metadata.
22. **submissions** — workspace, version, submitter, summary, status, submitted timestamp.
23. **submission_items** — submission, deliverable type, title, description, URL/attachment reference.
24. **evaluator_assignments** — submission/challenge, evaluator, assignment status.
25. **evaluations** — evaluator, submission version, status, total score, feedback, timestamps.
26. **evaluation_scores** — evaluation, criterion, score, comments.
27. **contribution_records** — user, workspace, contribution type, source, evidence reference, verification status, reviewer.
28. **impact_metrics** — solution, metric name, value, unit, baseline, method, evidence, verification status.
29. **solutions** — completed challenge, team, outcome summary, visibility, publication and verification status.
30. **notifications** — recipient, type, payload, read status, timestamps.
31. **notification_preferences** — user settings by in-app notification category.
32. **invitations** — invitee, inviter, target resource, token hash, expiry, status.
33. **reports** — reporter, reported resource, reason, status, moderation outcome.
34. **audit_logs** — actor, action, resource type/id, safe metadata, timestamp, correlation ID.
35. **refresh_sessions** — hashed refresh token/session identifier, user, expiry, revoked timestamp, device metadata where appropriate.

### Data integrity rules

- Unique normalized email and username.
- Unique organization slug.
- Prevent duplicate active challenge applications.
- Prevent duplicate active team membership.
- Ensure all foreign key relationships and deletion semantics are explicit.
- Store monetary amounts as integer minor units or a precise decimal type, never floating point.
- Store time instants consistently (UTC in the database) and render in the user's or challenge's relevant time zone.
- Use database constraints for critical invariants in addition to service-layer validation.
- Preserve important history rather than hard-deleting records that are needed for audit, attribution, or disputes.
- Avoid storing computed dashboard totals if they can be derived cheaply; use a documented strategy if caching aggregates.

---

# 9. Initial API surface

Design complete request/response DTOs and permission checks. The following list is a functional guide; refine it as required.

## Authentication and users

```text
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh
POST   /api/v1/auth/recovery-codes/rotate
POST   /api/v1/auth/recover
POST   /api/v1/auth/change-password
GET    /api/v1/users/me
PATCH  /api/v1/users/me
GET    /api/v1/users/{username}
GET    /api/v1/users/me/profile-completion
```

## Organizations

```text
POST   /api/v1/organizations
GET    /api/v1/organizations/{slug}
PATCH  /api/v1/organizations/{organizationId}
GET    /api/v1/organizations/{organizationId}/members
POST   /api/v1/organizations/{organizationId}/invitations
POST   /api/v1/invitations/{token}/accept
PATCH  /api/v1/organizations/{organizationId}/members/{userId}
DELETE /api/v1/organizations/{organizationId}/members/{userId}
```

## Challenges

```text
POST   /api/v1/challenges
GET    /api/v1/challenges
GET    /api/v1/challenges/{challengeId}
PATCH  /api/v1/challenges/{challengeId}
POST   /api/v1/challenges/{challengeId}/publish
POST   /api/v1/challenges/{challengeId}/pause
POST   /api/v1/challenges/{challengeId}/close
POST   /api/v1/challenges/{challengeId}/report
GET    /api/v1/challenges/{challengeId}/applications
```

## Applications and teams

```text
POST   /api/v1/challenges/{challengeId}/applications
GET    /api/v1/users/me/applications
GET    /api/v1/applications/{applicationId}
POST   /api/v1/applications/{applicationId}/shortlist
POST   /api/v1/applications/{applicationId}/accept
POST   /api/v1/applications/{applicationId}/reject
POST   /api/v1/applications/{applicationId}/request-clarification
POST   /api/v1/teams
GET    /api/v1/teams/{teamId}
POST   /api/v1/teams/{teamId}/invitations
POST   /api/v1/teams/{teamId}/invitations/{invitationId}/accept
PATCH  /api/v1/teams/{teamId}/members/{userId}
```

## Workspaces and delivery

```text
GET    /api/v1/workspaces/{workspaceId}
GET    /api/v1/workspaces/{workspaceId}/activity
GET    /api/v1/workspaces/{workspaceId}/milestones
POST   /api/v1/workspaces/{workspaceId}/milestones
PATCH  /api/v1/milestones/{milestoneId}
POST   /api/v1/milestones/{milestoneId}/tasks
PATCH  /api/v1/tasks/{taskId}
POST   /api/v1/tasks/{taskId}/comments
POST   /api/v1/workspaces/{workspaceId}/research-items
POST   /api/v1/workspaces/{workspaceId}/decisions
POST   /api/v1/workspaces/{workspaceId}/attachments/upload-session
POST   /api/v1/workspaces/{workspaceId}/submissions
GET    /api/v1/submissions/{submissionId}
POST   /api/v1/submissions/{submissionId}/evaluate
POST   /api/v1/submissions/{submissionId}/request-revision
POST   /api/v1/submissions/{submissionId}/finalize
```

## Notifications, solutions, and administration

```text
GET    /api/v1/notifications
POST   /api/v1/notifications/{notificationId}/read
POST   /api/v1/notifications/read-all
GET    /api/v1/solutions
GET    /api/v1/solutions/{solutionId}
POST   /api/v1/workspaces/{workspaceId}/complete-solution
GET    /api/v1/admin/moderation/reports
POST   /api/v1/admin/moderation/reports/{reportId}/resolve
GET    /api/v1/admin/audit-logs
```

Do not blindly implement this list as CRUD. Each endpoint must enforce business rules, valid state transitions, authorization, validation, and consistent error handling.

---

# 10. Business rules and state machines

Explicitly model state transitions. Avoid arbitrary status mutation from generic PATCH endpoints.

## 10.1 Challenge lifecycle

Suggested flow:

```text
DRAFT -> PENDING_REVIEW -> PUBLISHED -> PAUSED -> PUBLISHED
                                  |             |
                                  v             v
                                CLOSED <-------+
                                  |
                                  v
                               ARCHIVED
```

Rejected challenges may return to DRAFT after required changes. Define which roles can trigger each transition and whether a transition requires a reason.

## 10.2 Application lifecycle

```text
DRAFT -> SUBMITTED -> UNDER_REVIEW -> SHORTLISTED -> ACCEPTED
                                      |               |
                                      v               v
                                   REJECTED         WITHDRAWN
```

Include clarification-request handling without losing the application's history. Define whether a user can withdraw after acceptance and how that affects team membership.

## 10.3 Submission lifecycle

```text
DRAFT -> SUBMITTED -> UNDER_EVALUATION -> ACCEPTED
                         |                   |
                         v                   v
                    REVISION_REQUESTED    FINALIZED
                         |
                         v
                    RESUBMITTED
```

Use versioned submissions. A reviewer must know which version they evaluated.

## 10.4 Verification states

Use explicit states such as:

- SELF_REPORTED
- EVIDENCE_ATTACHED
- PEER_CONFIRMED
- PUBLISHER_CONFIRMED
- PLATFORM_VERIFIED
- DISPUTED

Do not collapse all evidence into a generic “verified” badge.

---

# 11. Security, privacy, and reliability

Treat security as a core feature, not a final polish step.

## Security checklist

- Secure password hashing.
- Token/session rotation and revocation.
- CSRF protection when cookie-based authentication is used.
- CORS allowlist configured per environment; never use permissive wildcard origins with credentials.
- Server-side authorization for every private resource.
- Input validation and output encoding.
- SQL injection protection through parameterized ORM/query usage.
- XSS-safe rendering; sanitize permitted rich text/Markdown.
- Rate limiting and abuse controls.
- Secure upload handling and private object permissions.
- Secret management through environment variables or a secrets manager.
- Security headers and HTTPS in production.
- Audit logging for sensitive actions.
- Dependency scanning and regular updates.
- Avoid leaking account existence, private profile data, organization data, or workspace membership.
- Do not log access tokens, refresh tokens, reset tokens, passwords, private file URLs, or sensitive personal data.

## Reliability checklist

- Transactional consistency for application acceptance, team creation, membership, and submission finalization.
- Safe handling of duplicate requests and retries.
- Database indexes for high-use search/filter paths.
- Pagination for every potentially large list.
- Timeouts and retries for external services, with bounded retry policies.
- Durable notification persistence.
- Health and readiness endpoints.
- Structured logs with correlation IDs.
- Centralized exception handling.
- Graceful empty/error states in the frontend.
- Database backup and restore documentation.
- Avoid N+1 queries and unbounded collection fetching.
- Use optimistic locking or another explicit concurrency strategy for high-conflict resources.

## Privacy requirements

- Collect only data required for the service.
- Provide profile visibility controls.
- Keep applications and private workspaces private to authorized participants.
- Do not reveal personal email/phone details in public profiles by default.
- Provide account deactivation and a documented data deletion/export process, subject to legitimate audit and dispute retention needs.
- Define attachment retention and deletion policies.

---

# 12. Performance and scalability

Build for a sensible first production deployment while leaving room to grow.

- Use server-side pagination and filtering.
- Add database indexes based on access patterns.
- Avoid loading full workspaces and all activity at once.
- Use lazy loading for non-critical page sections.
- Cache only safe, frequently requested data; define invalidation rules.
- Use lightweight scheduled Spring jobs and a PostgreSQL outbox/job table for notifications, report generation, and retryable work. Do not introduce a separate queue service.
- Use WebSockets/SSE for targeted real-time updates, not constant full-page polling.
- Keep file bytes out of application database rows.
- Add query and endpoint timing to operational logs/metrics.
- Provide a reasonable rate limit and request-size limit.
- Do not introduce Kafka, Kubernetes, Elasticsearch, or microservices without a measured requirement. The default MVP should run comfortably with the stack described above.

---

# 13. Testing strategy

Tests are mandatory. Prioritize the rules that protect data, trust, and workflow correctness.

## Backend tests

- Unit tests for challenge/application/submission state transitions.
- Unit tests for rubric scoring and team eligibility rules.
- Repository tests for constraints and query behavior.
- Integration tests for authentication and authorization.
- Integration tests ensuring a user cannot access another team's private workspace.
- Integration tests for organization role boundaries.
- Integration tests for duplicate applications and duplicate invitations.
- Integration tests for acceptance + team/workspace creation transaction.
- Integration tests for file access authorization.
- Integration tests for evaluator access and submission versioning.
- Testcontainers for PostgreSQL and Valkey where practical; use deterministic test containers and do not depend on external cloud accounts.

## Frontend tests

- Vitest + React Testing Library component tests for forms, validation, and permission-aware actions.
- Tests for API error and loading states using mocked HTTP boundaries; Playwright for browser-level end-to-end tests.
- Tests for challenge filters and search query serialization.
- Tests for application submission and status display.
- Tests for workspace task and milestone interactions.
- Accessibility checks for important screens.

## End-to-end tests

At minimum, automate these flows:

1. Register/login and complete builder profile.
2. Create organization and invite a member.
3. Create and publish a challenge.
4. Discover challenge and submit an application as another user.
5. Review and accept an application.
6. Form a team and open its workspace.
7. Create milestone/tasks and attach research.
8. Submit a deliverable package.
9. Evaluate and finalize a submission.
10. Publish a solution and view its impact/evidence page.
11. Verify a non-member cannot access the private workspace.

Do not rely exclusively on snapshot tests. Test behavior and permissions.

---

# 14. Local development and deployment

## Local environment

Provide a Docker Compose setup with:

- PostgreSQL for authoritative application data.
- Valkey 8 (Redis protocol compatible) for cache and rate-limit development.
- Mailpit for local email preview/testing.
- A persistent local upload directory mounted outside the source tree.

The React frontend and Spring Boot backend may run outside containers for faster development. Include health checks, named volumes for PostgreSQL, and safe local-only credentials. Never treat Valkey as durable storage. Cloudflare R2 and Resend are optional external integrations; the application must run without their credentials.

## Environment configuration

Create `.env.example` with safe placeholders for:

- Database URL, username, password, and small HikariCP pool settings.
- JWT/session secrets and refresh-token cookie settings.
- Frontend origin, public API origin, and Vercel-to-Render API proxy settings.
- CORS allowed origins and WebSocket origin allowlist.
- Redis/Valkey host, port, username/password if provided, and TLS setting.
- Local file-storage root, maximum upload size, and allowed MIME types.
- Cloudflare R2 account endpoint, bucket, access key ID, secret access key, region (`auto` where required), and public asset base URL only if intentionally enabled.
- Resend API key and verified sender address/domain; these remain optional.
- Mailpit host/port for local email preview.
- GitHub OAuth credentials only if optional GitHub integration is implemented.

Do not include real secrets in source control. Validate required configuration at startup. Missing optional R2/Resend settings must disable only those integrations, not prevent local startup. Fail with a clear error message rather than silently running insecure production defaults.

## Deployment readiness

- Separate dev/test/staging/production configuration.
- Production build for React.
- Backend executable JAR/container image.
- Database migration strategy.
- HTTPS and secure cookie configuration.
- Reverse proxy configuration where required.
- Health/readiness checks.
- Log output to stdout/stderr in structured form.
- Document local storage and Cloudflare R2 configuration. Make it clear that the Render free filesystem is ephemeral and that Render Key Value is non-persistent.
- Include GitHub Actions workflows for Java/ Maven tests, frontend lint/tests/build, and optional container build. Use the free allowance responsibly.

---

# 15. Seed data and demo experience

Provide a deterministic local-development seed dataset with clearly fictional sample content:

- At least 3 organizations from different domains (for example, a nonprofit, a small startup, and an educational institution).
- At least 10 realistic challenges across software, sustainability, accessibility, education, public services, and hardware/IoT.
- At least 8 builder accounts with varied skills and roles.
- At least 2 teams and workspaces with populated milestones/tasks.
- At least 2 completed example solutions with sample impact metrics clearly labelled as demonstration data.
- Several application and evaluation states to demonstrate the workflow.

Seed data must never be automatically loaded into production. Provide documented local demo credentials only for the development profile, and make it impossible to deploy those credentials as production defaults.

---

# 16. Product analytics and dashboards

## Builder dashboard

Show actionable information:

- Profile completion guidance.
- Recommended challenges with reasons for recommendation.
- Active applications and their statuses.
- Active workspaces and upcoming deadlines.
- Assigned tasks and overdue items.
- Recent feedback and notifications.
- Completed solutions and verified contribution history.

## Organization dashboard

Show:

- Active/published/draft challenges.
- New applications awaiting review.
- Team and workspace progress.
- Upcoming deadlines.
- Submissions awaiting evaluation.
- Completed solutions and confirmed impact.
- Basic application and challenge conversion metrics.

## Platform administration dashboard

Show:

- User/organization/challenge counts.
- Challenges pending moderation.
- Open reports and resolution time.
- Abuse/rate-limit indicators where available.
- Recent privileged actions.

All metrics must be calculated from real records. Clearly label date ranges and definitions. Do not create fabricated graphs or arbitrary percentage changes.

---

# 17. Definition of done

The application is considered ready for an MVP review only when all the following are true:

### Product functionality

- [ ] A visitor can explore public challenges without signing in.
- [ ] A user can register, authenticate, recover an account, and manage a profile.
- [ ] A user can create an organization and manage members according to permissions.
- [ ] An authorized organization member can create and publish a challenge.
- [ ] A builder can search, filter, view, and apply to a challenge.
- [ ] A challenge manager can review and decide on applications.
- [ ] Accepted participants can form/join a team and access its workspace.
- [ ] Workspace users can manage milestones, tasks, discussions, research, decisions, and attachments.
- [ ] A team can submit a versioned deliverable package.
- [ ] An authorized evaluator can score and comment on a submission.
- [ ] A publisher can finalize the outcome.
- [ ] A completed solution can be published with evidence and impact metrics.
- [ ] Users receive persistent in-app notifications for key events.
- [ ] Moderators can process reports with auditable actions.

### Security and correctness

- [ ] API authorization is enforced server-side.
- [ ] Private resources cannot be accessed by unauthorized users, including by guessing IDs.
- [ ] Critical workflows use transactions and valid state transitions.
- [ ] Inputs are validated and errors are safe and consistent.
- [ ] File uploads/downloads enforce permissions and size/type restrictions.
- [ ] Secrets are not committed to source control.
- [ ] No production route relies on mock data.

### Engineering quality

- [ ] Database migrations can create a clean database.
- [ ] Automated tests pass.
- [ ] Frontend lint/type checks pass.
- [ ] Backend build and tests pass.
- [ ] The local application starts without any paid account, paid API key, or cloud dependency.
- [ ] PostgreSQL-only local infrastructure starts with the documented free container/runtime path.
- [ ] No required dependency can trigger a paid overage or automatic upgrade.
- [ ] OpenAPI documentation is available.
- [ ] README setup instructions work on a clean machine.
- [ ] Main screens are responsive and accessible.
- [ ] No dead buttons, broken links, or obvious console/server errors remain.

---

# 18. Recommended implementation sequence

Follow this sequence to reduce rework. Keep the repository runnable after each stage.

## Stage 1 — repository inspection and architecture

- Inspect existing code and tooling.
- Confirm Java, Spring Boot, Node, and package-manager versions.
- Create architecture notes and module boundaries.
- Establish linting, formatting, environment configuration, and a minimal PostgreSQL-only local container setup.
- Verify that no paid API key, cloud account, Resend account, or external payment provider is needed for local startup.
- Create initial database migrations and health checks.

## Stage 2 — design system and application shell

- Establish typography, spacing, colors, layout, navigation, buttons, inputs, dialogs, tables, badges, cards, and feedback components.
- Implement responsive public and authenticated shells.
- Build loading, empty, and error states.

## Stage 3 — authentication, profiles, and organizations

- Implement secure authentication and session handling.
- Implement builder profile management.
- Implement organization creation, membership, invitations, and role authorization.

## Stage 4 — challenge lifecycle and discovery

- Implement challenge creation/editor, publication state machine, categories, tags, search, filters, and detail pages.
- Add moderation rules and audit events.

## Stage 5 — applications, teams, and workspaces

- Implement applications and review pipeline.
- Implement team formation and invitations.
- Create workspace and enforce member/reviewer permissions.

## Stage 6 — collaboration and delivery

- Implement milestones, tasks, comments, research, decisions, files, and activity.
- Add notifications and real-time updates where useful.
- Implement submission versioning and evaluation.

## Stage 7 — proof of work and solution showcase

- Implement evidence records, verification states, impact metrics, completed solution publishing, and public solution pages.
- Add builder portfolio and organization dashboards.

## Stage 8 — hardening and release

- Run automated tests and end-to-end journeys.
- Test security boundaries and invalid state transitions.
- Fix responsive/accessibility issues.
- Profile slow queries and high-cost screens.
- Verify local container setup, clean migrations, seed isolation, and README instructions.
- Produce a final implementation report with known limitations.

Do not skip ahead to decorative analytics or optional integrations while core journeys are broken.

---

# 19. Final instruction to the engineering agent

Build SYNERGIA as a coherent, trustworthy, zero-cost-to-develop product that helps real people turn real problems into validated solutions.

The main experience should feel distinctive because of its **challenge lifecycle, evidence-based collaboration, and measurable impact**, not because of flashy visuals or a large number of generic features.

Make thoughtful product decisions. Keep the interface refined and consistent. Keep business logic explicit and testable. Keep APIs documented. Keep private data private. Make every important workflow work from beginning to end.

**Start by inspecting the repository, then implement the product in the recommended sequence. Do not return only a plan or a mockup. Deliver the working application and document exactly how to run and verify it. Do not add paid services or upgrade infrastructure. If a free-tier provider is unavailable or reaches a quota, preserve local functionality and clearly report the limitation instead of incurring a cost.**
