-- V6: Explicit showcase provenance columns across catalog entities + missing performance/integrity indexes.
-- All changes are strictly additive and safe for existing PostgreSQL databases.

ALTER TABLE organizations ADD COLUMN IF NOT EXISTS is_showcase BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS is_showcase BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS is_showcase BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS is_showcase BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE solutions ADD COLUMN IF NOT EXISTS is_showcase BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE contribution_records ADD COLUMN IF NOT EXISTS is_showcase BOOLEAN NOT NULL DEFAULT FALSE;

-- Backfill provenance for already-seeded showcase/dev catalog records using seeded email domains
UPDATE organizations o
SET is_showcase = TRUE
FROM users u
WHERE o.created_by = u.id
  AND (u.normalized_email LIKE '%@synergia-showcase.invalid' OR u.normalized_email LIKE '%@synergia.local');

UPDATE challenges c
SET is_showcase = TRUE
FROM users u
WHERE c.created_by = u.id
  AND (u.normalized_email LIKE '%@synergia-showcase.invalid' OR u.normalized_email LIKE '%@synergia.local');

UPDATE teams t
SET is_showcase = TRUE
FROM users u
WHERE t.lead_user_id = u.id
  AND (u.normalized_email LIKE '%@synergia-showcase.invalid' OR u.normalized_email LIKE '%@synergia.local');

-- Clear hardcoded public invite codes on non-loginable production showcase teams so outsiders cannot join them
UPDATE teams t
SET invite_code = NULL
FROM users u
WHERE t.lead_user_id = u.id
  AND u.normalized_email LIKE '%@synergia-showcase.invalid';

UPDATE workspaces w
SET is_showcase = TRUE
FROM teams t
WHERE w.team_id = t.id
  AND t.is_showcase = TRUE;

UPDATE solutions s
SET is_showcase = TRUE,
    is_sample_demo = TRUE
FROM workspaces w
WHERE s.workspace_id = w.id
  AND w.is_showcase = TRUE;

UPDATE contribution_records cr
SET is_showcase = TRUE
FROM workspaces w
WHERE cr.workspace_id = w.id
  AND w.is_showcase = TRUE;

-- Integrity & performance indexes identified in backend audit
CREATE UNIQUE INDEX IF NOT EXISTS uq_eval_assignment_challenge_wide
    ON evaluator_assignments (challenge_id, evaluator_id)
    WHERE workspace_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_evaluator_assignments_challenge
    ON evaluator_assignments (challenge_id);

CREATE INDEX IF NOT EXISTS idx_task_comments_task_created
    ON task_comments (task_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_challenge_req_skills_skill
    ON challenge_required_skills (skill_id, challenge_id);

CREATE INDEX IF NOT EXISTS idx_solutions_challenge
    ON solutions (challenge_id);

CREATE INDEX IF NOT EXISTS idx_solutions_public_browse
    ON solutions (visibility, verification_status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action_created
    ON audit_logs (action, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_created
    ON audit_logs (resource_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_challenges_status_created
    ON challenges (status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_challenges_created_by
    ON challenges (created_by);

CREATE INDEX IF NOT EXISTS idx_tasks_assignee_status_due
    ON tasks (assignee_id, status, due_at);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created
    ON notifications (recipient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_challenges_showcase
    ON challenges (is_showcase);

CREATE INDEX IF NOT EXISTS idx_solutions_showcase
    ON solutions (is_showcase, is_sample_demo);
