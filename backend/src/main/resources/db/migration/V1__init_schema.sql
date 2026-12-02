-- SYNERGIA Platform — Complete PostgreSQL Schema (V1)
-- Normalized relational schema with UUID keys, explicit constraints, partial unique indexes,
-- UTC timestamps, optimistic locking versions, and GIN full-text search indexes.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Users & Authentication
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    normalized_email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    platform_role VARCHAR(32) NOT NULL DEFAULT 'USER',
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    email_verification_token_hash VARCHAR(128),
    email_verification_expires_at TIMESTAMPTZ,
    matching_opt_out BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deactivated_at TIMESTAMPTZ
);

CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_verification_hash ON users(email_verification_token_hash) WHERE email_verification_token_hash IS NOT NULL;

CREATE TABLE recovery_codes (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_hash VARCHAR(128) NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recovery_codes_user ON recovery_codes(user_id) WHERE used_at IS NULL;

CREATE TABLE refresh_sessions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    family_id UUID NOT NULL,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    replaced_by_id UUID,
    user_agent VARCHAR(255),
    ip_hash VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_sessions_user ON refresh_sessions(user_id);
CREATE INDEX idx_refresh_sessions_family ON refresh_sessions(family_id);

-- 2. Builder Profiles, Skills & Interests
CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    username VARCHAR(64) NOT NULL UNIQUE,
    display_name VARCHAR(120) NOT NULL,
    headline VARCHAR(180),
    biography TEXT,
    avatar_url VARCHAR(512),
    availability VARCHAR(32) NOT NULL DEFAULT 'AVAILABLE',
    weekly_hours INT,
    timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
    location VARCHAR(120),
    experience_level VARCHAR(32) NOT NULL DEFAULT 'INTERMEDIATE',
    preferred_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
    portfolio_links JSONB NOT NULL DEFAULT '[]'::jsonb,
    visibility VARCHAR(32) NOT NULL DEFAULT 'PUBLIC',
    show_availability BOOLEAN NOT NULL DEFAULT TRUE,
    show_links BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_visibility ON user_profiles(visibility);

CREATE TABLE skills (
    id UUID PRIMARY KEY,
    slug VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(80) NOT NULL,
    category VARCHAR(64) NOT NULL
);

CREATE TABLE user_skills (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    proficiency VARCHAR(32) NOT NULL DEFAULT 'INTERMEDIATE',
    years_experience INT,
    evidence_note VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, skill_id)
);

CREATE INDEX idx_user_skills_skill ON user_skills(skill_id);

CREATE TABLE user_interests (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    interest VARCHAR(80) NOT NULL,
    PRIMARY KEY (user_id, interest)
);

-- 3. Organizations & Invitations
CREATE TABLE organizations (
    id UUID PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    org_type VARCHAR(48) NOT NULL,
    website VARCHAR(512),
    logo_url VARCHAR(512),
    visibility VARCHAR(32) NOT NULL DEFAULT 'PUBLIC',
    verification_status VARCHAR(32) NOT NULL DEFAULT 'UNVERIFIED',
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_organizations_visibility ON organizations(visibility, status);

CREATE TABLE organization_members (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    removed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_org_members_active ON organization_members(organization_id, user_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_org_members_user ON organization_members(user_id) WHERE status = 'ACTIVE';

CREATE TABLE invitations (
    id UUID PRIMARY KEY,
    resource_type VARCHAR(32) NOT NULL,
    resource_id UUID NOT NULL,
    inviter_id UUID NOT NULL REFERENCES users(id),
    invitee_user_id UUID REFERENCES users(id),
    invitee_email VARCHAR(255),
    intended_role VARCHAR(32) NOT NULL,
    responsibilities VARCHAR(300),
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    expires_at TIMESTAMPTZ NOT NULL,
    responded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invitations_resource ON invitations(resource_type, resource_id, status);
CREATE INDEX idx_invitations_invitee_user ON invitations(invitee_user_id) WHERE status = 'PENDING';
CREATE INDEX idx_invitations_invitee_email ON invitations(invitee_email) WHERE status = 'PENDING';

-- 4. Challenges, Categories, Skills & Evaluation Rubrics
CREATE TABLE challenge_categories (
    id UUID PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(300),
    display_order INT NOT NULL DEFAULT 0
);

CREATE TABLE challenges (
    id UUID PRIMARY KEY,
    slug VARCHAR(160) NOT NULL UNIQUE,
    organization_id UUID REFERENCES organizations(id),
    created_by UUID NOT NULL REFERENCES users(id),
    category_id UUID NOT NULL REFERENCES challenge_categories(id),
    title VARCHAR(200) NOT NULL,
    summary VARCHAR(400) NOT NULL,
    problem_statement TEXT NOT NULL,
    background_context TEXT,
    desired_outcome TEXT NOT NULL,
    constraints_text TEXT,
    expected_deliverables TEXT NOT NULL,
    eligibility_requirements TEXT,
    difficulty VARCHAR(32) NOT NULL DEFAULT 'INTERMEDIATE',
    participation_mode VARCHAR(32) NOT NULL DEFAULT 'EITHER',
    visibility VARCHAR(32) NOT NULL DEFAULT 'PUBLIC',
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    moderation_note VARCHAR(600),
    blind_evaluation BOOLEAN NOT NULL DEFAULT FALSE,
    allow_resubmission BOOLEAN NOT NULL DEFAULT TRUE,
    max_participants INT,
    max_team_size INT,
    reward_description VARCHAR(500),
    reward_currency VARCHAR(12),
    reward_amount_minor BIGINT,
    reward_terms TEXT,
    application_opens_at TIMESTAMPTZ,
    application_closes_at TIMESTAMPTZ,
    starts_at TIMESTAMPTZ,
    due_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    popularity_score INT NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_challenges_discovery ON challenges(status, visibility, category_id, published_at DESC);
CREATE INDEX idx_challenges_org ON challenges(organization_id, status);
CREATE INDEX idx_challenges_due ON challenges(due_at) WHERE status = 'PUBLISHED';
CREATE INDEX idx_challenges_fts ON challenges USING GIN (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(problem_statement, ''))
);

CREATE TABLE challenge_tags (
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    tag VARCHAR(64) NOT NULL,
    PRIMARY KEY (challenge_id, tag)
);

CREATE INDEX idx_challenge_tags_tag ON challenge_tags(tag);

CREATE TABLE challenge_required_skills (
    id UUID PRIMARY KEY,
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    importance VARCHAR(24) NOT NULL DEFAULT 'REQUIRED',
    UNIQUE (challenge_id, skill_id)
);

CREATE TABLE evaluation_criteria (
    id UUID PRIMARY KEY,
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500),
    max_score INT NOT NULL,
    weight_percent INT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    CONSTRAINT chk_criterion_positive CHECK (max_score > 0 AND weight_percent > 0 AND weight_percent <= 100)
);

CREATE INDEX idx_eval_criteria_challenge ON evaluation_criteria(challenge_id, sort_order);

-- 5. Applications
CREATE TABLE challenge_applications (
    id UUID PRIMARY KEY,
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    applicant_id UUID NOT NULL REFERENCES users(id),
    motivation TEXT NOT NULL,
    relevant_experience TEXT,
    proposed_contribution TEXT,
    availability_note VARCHAR(300),
    portfolio_links JSONB NOT NULL DEFAULT '[]'::jsonb,
    preferred_team_id UUID,
    status VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED',
    clarification_prompt TEXT,
    clarification_response TEXT,
    reviewer_id UUID REFERENCES users(id),
    review_note TEXT,
    reviewed_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_active_challenge_application
    ON challenge_applications(challenge_id, applicant_id)
    WHERE status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED');

CREATE INDEX idx_applications_challenge_status ON challenge_applications(challenge_id, status, created_at DESC);
CREATE INDEX idx_applications_applicant ON challenge_applications(applicant_id, created_at DESC);

CREATE TABLE application_events (
    id UUID PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES challenge_applications(id) ON DELETE CASCADE,
    actor_id UUID NOT NULL REFERENCES users(id),
    event_type VARCHAR(48) NOT NULL,
    from_status VARCHAR(32),
    to_status VARCHAR(32),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_application_events_app ON application_events(application_id, created_at ASC);

-- 6. Teams & Workspaces
CREATE TABLE teams (
    id UUID PRIMARY KEY,
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(600),
    lead_user_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    max_size INT,
    invite_code VARCHAR(32) UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_teams_challenge ON teams(challenge_id);

CREATE TABLE team_members (
    id UUID PRIMARY KEY,
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    role VARCHAR(32) NOT NULL DEFAULT 'CONTRIBUTOR',
    responsibilities VARCHAR(300),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    left_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_team_members_active ON team_members(team_id, user_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_team_members_user ON team_members(user_id) WHERE status = 'ACTIVE';

CREATE TABLE workspaces (
    id UUID PRIMARY KEY,
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    team_id UUID NOT NULL UNIQUE REFERENCES teams(id) ON DELETE CASCADE,
    title VARCHAR(160) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_workspaces_challenge ON workspaces(challenge_id);

-- 7. Milestones, Tasks, Discussions, Research, Decisions, Attachments
CREATE TABLE milestones (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    title VARCHAR(160) NOT NULL,
    description TEXT,
    due_at TIMESTAMPTZ,
    status VARCHAR(32) NOT NULL DEFAULT 'PLANNED',
    sort_order INT NOT NULL DEFAULT 0,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_milestones_workspace ON milestones(workspace_id, sort_order);

CREATE TABLE tasks (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    milestone_id UUID REFERENCES milestones(id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'TODO',
    priority VARCHAR(24) NOT NULL DEFAULT 'MEDIUM',
    assignee_id UUID REFERENCES users(id),
    due_at TIMESTAMPTZ,
    labels JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_by UUID NOT NULL REFERENCES users(id),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_workspace ON tasks(workspace_id, status);
CREATE INDEX idx_tasks_milestone ON tasks(milestone_id);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id) WHERE assignee_id IS NOT NULL;

CREATE TABLE task_history (
    id UUID PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    actor_id UUID NOT NULL REFERENCES users(id),
    field_name VARCHAR(48) NOT NULL,
    old_value VARCHAR(255),
    new_value VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_history_task ON task_history(task_id, created_at DESC);

CREATE TABLE task_comments (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id),
    parent_comment_id UUID REFERENCES task_comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    hidden BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comments_workspace_task ON task_comments(workspace_id, task_id, created_at ASC);

CREATE TABLE attachments (
    id UUID PRIMARY KEY,
    storage_key VARCHAR(255) NOT NULL UNIQUE,
    storage_provider VARCHAR(32) NOT NULL,
    display_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    size_bytes BIGINT NOT NULL,
    sha256 VARCHAR(64) NOT NULL,
    uploader_id UUID NOT NULL REFERENCES users(id),
    resource_type VARCHAR(32) NOT NULL,
    resource_id UUID NOT NULL,
    visibility VARCHAR(32) NOT NULL DEFAULT 'WORKSPACE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_attachments_resource ON attachments(resource_type, resource_id);

CREATE TABLE research_items (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    url VARCHAR(1024),
    attachment_id UUID REFERENCES attachments(id) ON DELETE SET NULL,
    summary TEXT,
    source_type VARCHAR(48) NOT NULL DEFAULT 'ARTICLE',
    tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT,
    added_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_research_workspace ON research_items(workspace_id, created_at DESC);

CREATE TABLE decision_records (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    context TEXT NOT NULL,
    decision_text TEXT NOT NULL,
    alternatives_considered TEXT,
    consequences TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'ACCEPTED',
    owner_id UUID NOT NULL REFERENCES users(id),
    superseded_by_id UUID REFERENCES decision_records(id),
    decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_decisions_workspace ON decision_records(workspace_id, decided_at DESC);

-- 8. Submissions & Evaluations
CREATE TABLE submissions (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    challenge_id UUID NOT NULL REFERENCES challenges(id),
    version_number INT NOT NULL,
    submitted_by UUID NOT NULL REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    summary TEXT NOT NULL,
    demo_url VARCHAR(1024),
    repo_url VARCHAR(1024),
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    final_outcome VARCHAR(48),
    final_decision_note TEXT,
    extension_requested BOOLEAN NOT NULL DEFAULT FALSE,
    extension_reason VARCHAR(500),
    submitted_at TIMESTAMPTZ,
    finalized_at TIMESTAMPTZ,
    finalized_by UUID REFERENCES users(id),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (workspace_id, version_number)
);

CREATE INDEX idx_submissions_challenge ON submissions(challenge_id, status);

CREATE TABLE submission_items (
    id UUID PRIMARY KEY,
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    item_type VARCHAR(48) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    external_url VARCHAR(1024),
    attachment_id UUID REFERENCES attachments(id) ON DELETE SET NULL
);

CREATE INDEX idx_submission_items_sub ON submission_items(submission_id);

CREATE TABLE evaluator_assignments (
    id UUID PRIMARY KEY,
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
    evaluator_id UUID NOT NULL REFERENCES users(id),
    assigned_by UUID NOT NULL REFERENCES users(id),
    status VARCHAR(32) NOT NULL DEFAULT 'ASSIGNED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (challenge_id, workspace_id, evaluator_id)
);

CREATE TABLE evaluations (
    id UUID PRIMARY KEY,
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    evaluator_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED',
    weighted_score NUMERIC(5, 2) NOT NULL,
    feedback TEXT NOT NULL,
    feedback_released BOOLEAN NOT NULL DEFAULT FALSE,
    recommendation VARCHAR(48) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (submission_id, evaluator_id)
);

CREATE TABLE evaluation_scores (
    id UUID PRIMARY KEY,
    evaluation_id UUID NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    criterion_id UUID NOT NULL REFERENCES evaluation_criteria(id),
    score INT NOT NULL,
    comment TEXT,
    UNIQUE (evaluation_id, criterion_id)
);

-- 9. Proof of Work, Solutions & Impact Metrics
CREATE TABLE solutions (
    id UUID PRIMARY KEY,
    slug VARCHAR(160) NOT NULL UNIQUE,
    challenge_id UUID NOT NULL REFERENCES challenges(id),
    team_id UUID NOT NULL REFERENCES teams(id),
    workspace_id UUID NOT NULL UNIQUE REFERENCES workspaces(id),
    submission_id UUID REFERENCES submissions(id),
    title VARCHAR(200) NOT NULL,
    outcome_summary TEXT NOT NULL,
    validation_notes TEXT,
    lessons_learned TEXT,
    future_work TEXT,
    demo_url VARCHAR(1024),
    visibility VARCHAR(32) NOT NULL DEFAULT 'PUBLIC',
    verification_status VARCHAR(32) NOT NULL DEFAULT 'EVIDENCE_ATTACHED',
    is_sample_demo BOOLEAN NOT NULL DEFAULT FALSE,
    published_by UUID NOT NULL REFERENCES users(id),
    confirmed_by UUID REFERENCES users(id),
    confirmed_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_solutions_public ON solutions(visibility, published_at DESC);

CREATE TABLE impact_metrics (
    id UUID PRIMARY KEY,
    solution_id UUID NOT NULL REFERENCES solutions(id) ON DELETE CASCADE,
    metric_name VARCHAR(120) NOT NULL,
    metric_value VARCHAR(80) NOT NULL,
    unit VARCHAR(48) NOT NULL,
    baseline_value VARCHAR(80),
    measurement_method VARCHAR(300) NOT NULL,
    evidence_url VARCHAR(1024),
    verification_status VARCHAR(32) NOT NULL DEFAULT 'SELF_REPORTED',
    confirmed_by UUID REFERENCES users(id),
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_impact_metrics_solution ON impact_metrics(solution_id);

CREATE TABLE contribution_records (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    workspace_id UUID NOT NULL REFERENCES workspaces(id),
    challenge_id UUID NOT NULL REFERENCES challenges(id),
    contribution_type VARCHAR(48) NOT NULL,
    title VARCHAR(200) NOT NULL,
    summary VARCHAR(600),
    evidence_url VARCHAR(1024),
    verification_status VARCHAR(32) NOT NULL DEFAULT 'SELF_REPORTED',
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMPTZ,
    dispute_note VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contributions_user ON contribution_records(user_id, created_at DESC);

-- 10. Notifications, Email Logs, Reports, Audit Logs & Outbox
CREATE TABLE notifications (
    id UUID PRIMARY KEY,
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(48) NOT NULL,
    title VARCHAR(200) NOT NULL,
    body VARCHAR(600) NOT NULL,
    action_url VARCHAR(512),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_recipient ON notifications(recipient_id, read_at, created_at DESC);

CREATE TABLE notification_preferences (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(48) NOT NULL,
    in_app_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    email_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (user_id, category)
);

CREATE TABLE email_delivery_logs (
    id UUID PRIMARY KEY,
    recipient_email VARCHAR(255) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    provider VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL,
    error_message VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reports (
    id UUID PRIMARY KEY,
    reporter_id UUID NOT NULL REFERENCES users(id),
    target_type VARCHAR(32) NOT NULL,
    target_id UUID NOT NULL,
    reason VARCHAR(120) NOT NULL,
    details TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    reviewer_id UUID REFERENCES users(id),
    resolution_action VARCHAR(48),
    resolution_notes TEXT,
    appeal_note TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_status ON reports(status, created_at DESC);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY,
    actor_id UUID REFERENCES users(id),
    actor_email VARCHAR(255),
    action VARCHAR(80) NOT NULL,
    resource_type VARCHAR(48) NOT NULL,
    resource_id UUID,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    correlation_id VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);

CREATE TABLE outbox_events (
    id UUID PRIMARY KEY,
    event_type VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    attempts INT NOT NULL DEFAULT 0,
    last_error VARCHAR(500),
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_outbox_pending ON outbox_events(status, next_attempt_at) WHERE status = 'PENDING';
