-- SYNERGIA Platform — Search & Query Performance Indexes (V3)
-- Activates pg_trgm trigram GIN indexes for case-insensitive substring/ILIKE search,
-- adds full-text search index on public solutions, and indexes high-traffic foreign-key lookups.

CREATE INDEX IF NOT EXISTS idx_challenges_title_trgm ON challenges USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_challenges_summary_trgm ON challenges USING GIN (summary gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_challenges_pub_popularity ON challenges(status, visibility, popularity_score DESC, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_orgs_name_trgm ON organizations USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_challenge_tags_tag_trgm ON challenge_tags USING GIN (tag gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_solutions_title_trgm ON solutions USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_solutions_summary_trgm ON solutions USING GIN (outcome_summary gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_solutions_fts ON solutions USING GIN (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(outcome_summary, ''))
);

CREATE INDEX IF NOT EXISTS idx_evaluator_assignments_eval ON evaluator_assignments(evaluator_id, challenge_id);
CREATE INDEX IF NOT EXISTS idx_eval_scores_eval ON evaluation_scores(evaluation_id);
CREATE INDEX IF NOT EXISTS idx_contributions_workspace ON contribution_records(workspace_id);
