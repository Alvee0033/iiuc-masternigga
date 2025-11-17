-- ============================================
-- SKILL MATCH ANALYSIS CACHE OPTIMIZATION
-- ============================================
-- This migration enhances the skill match caching system to:
-- 1. Store detailed match scores with expiry
-- 2. Implement cache invalidation triggers
-- 3. Add performance metrics
-- 4. Enable efficient cache lookups

-- 1. Enhance job_skill_analysis table with additional caching fields
ALTER TABLE IF EXISTS job_skill_analysis
ADD COLUMN IF NOT EXISTS cache_valid_until TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW() + INTERVAL '30 days'),
ADD COLUMN IF NOT EXISTS is_cached BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS cache_hit_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS ai_call_count INTEGER DEFAULT 0;

-- Create index for cache validity checks
CREATE INDEX IF NOT EXISTS idx_job_skill_analysis_cache_valid 
    ON job_skill_analysis(cache_valid_until DESC);

-- Create index for recently cached analyses (performance optimization)
CREATE INDEX IF NOT EXISTS idx_job_skill_analysis_recent_cache 
    ON job_skill_analysis(job_id, candidate_id, cache_valid_until DESC);

-- 2. Create a table to track cache invalidation events
CREATE TABLE IF NOT EXISTS skill_analysis_cache_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(50) NOT NULL, -- 'skill_added', 'skill_removed', 'skill_updated', 'job_updated'
    related_entity_id UUID NOT NULL, -- job_id or candidate_id
    related_entity_type VARCHAR(50) NOT NULL, -- 'job' or 'candidate'
    affected_analysis_count INTEGER DEFAULT 0,
    event_timestamp TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Create indexes for cache event tracking
CREATE INDEX IF NOT EXISTS idx_cache_events_entity 
    ON skill_analysis_cache_events(related_entity_id, related_entity_type);
CREATE INDEX IF NOT EXISTS idx_cache_events_type 
    ON skill_analysis_cache_events(event_type, event_timestamp DESC);

-- 3. Create a table to store skill match scores separately for faster lookups
CREATE TABLE IF NOT EXISTS skill_match_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    overall_match_percentage INTEGER NOT NULL,
    required_skills_matched INTEGER DEFAULT 0,
    required_skills_total INTEGER DEFAULT 0,
    preferred_skills_matched INTEGER DEFAULT 0,
    preferred_skills_total INTEGER DEFAULT 0,
    nice_to_have_matched INTEGER DEFAULT 0,
    nice_to_have_total INTEGER DEFAULT 0,
    score_computed_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    score_valid_until TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW() + INTERVAL '30 days'),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    UNIQUE(job_id, candidate_id)
);

-- Indexes for skill match scores
CREATE INDEX IF NOT EXISTS idx_skill_match_scores_job_id 
    ON skill_match_scores(job_id);
CREATE INDEX IF NOT EXISTS idx_skill_match_scores_candidate_id 
    ON skill_match_scores(candidate_id);
CREATE INDEX IF NOT EXISTS idx_skill_match_scores_valid_until 
    ON skill_match_scores(score_valid_until DESC);
CREATE INDEX IF NOT EXISTS idx_skill_match_scores_percentage 
    ON skill_match_scores(overall_match_percentage DESC);

-- Enable RLS for skill_match_scores
ALTER TABLE skill_match_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidates can view their own match scores"
    ON skill_match_scores FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM candidate_profiles
            WHERE candidate_profiles.id = skill_match_scores.candidate_id
            AND candidate_profiles.user_id = auth.uid()
        )
    );

CREATE POLICY "Recruiters can view match scores for their jobs"
    ON skill_match_scores FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM jobs
            JOIN recruiter_profiles ON jobs.recruiter_id = recruiter_profiles.id
            WHERE jobs.id = skill_match_scores.job_id
            AND recruiter_profiles.user_id = auth.uid()
        )
    );

CREATE POLICY "System can insert/update match scores"
    ON skill_match_scores FOR ALL
    USING (true);

-- Trigger for updated_at on skill_match_scores
CREATE TRIGGER update_skill_match_scores_updated_at 
    BEFORE UPDATE ON skill_match_scores
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4. Function to invalidate cache when skills change
CREATE OR REPLACE FUNCTION invalidate_skill_analysis_cache()
RETURNS TRIGGER AS $$
BEGIN
    -- Log the cache invalidation event
    INSERT INTO skill_analysis_cache_events (event_type, related_entity_id, related_entity_type, event_timestamp)
    VALUES (TG_ARGV[0], NEW.candidate_id, 'candidate', TIMEZONE('utc', NOW()));
    
    -- Invalidate cached analyses for this candidate
    UPDATE job_skill_analysis
    SET cache_valid_until = TIMEZONE('utc', NOW()),
        is_cached = false
    WHERE candidate_id = NEW.candidate_id;
    
    -- Invalidate match scores
    UPDATE skill_match_scores
    SET score_valid_until = TIMEZONE('utc', NOW())
    WHERE candidate_id = NEW.candidate_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Function to invalidate cache when job skills change
CREATE OR REPLACE FUNCTION invalidate_job_skill_cache()
RETURNS TRIGGER AS $$
BEGIN
    -- Get the job_id from the job_skills table
    -- Log the cache invalidation event
    INSERT INTO skill_analysis_cache_events (event_type, related_entity_id, related_entity_type, event_timestamp)
    VALUES ('job_updated', NEW.job_id, 'job', TIMEZONE('utc', NOW()));
    
    -- Invalidate cached analyses for this job
    UPDATE job_skill_analysis
    SET cache_valid_until = TIMEZONE('utc', NOW()),
        is_cached = false
    WHERE job_id = NEW.job_id;
    
    -- Invalidate match scores
    UPDATE skill_match_scores
    SET score_valid_until = TIMEZONE('utc', NOW())
    WHERE job_id = NEW.job_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. Triggers to invalidate cache when skills are modified
CREATE TRIGGER trigger_invalidate_candidate_skills_cache
    AFTER INSERT OR UPDATE OR DELETE ON candidate_skills
    FOR EACH ROW
    EXECUTE FUNCTION invalidate_skill_analysis_cache('skill_modified');

CREATE TRIGGER trigger_invalidate_job_skills_cache
    AFTER INSERT OR UPDATE OR DELETE ON job_skills
    FOR EACH ROW
    EXECUTE FUNCTION invalidate_job_skill_cache();

-- 7. Function to clean up expired cache entries
CREATE OR REPLACE FUNCTION cleanup_expired_skill_cache()
RETURNS TABLE(deleted_analyses INTEGER, deleted_scores INTEGER) AS $$
DECLARE
    v_deleted_analyses INTEGER;
    v_deleted_scores INTEGER;
BEGIN
    -- Delete expired analyses (older than 30 days with no access)
    DELETE FROM job_skill_analysis
    WHERE cache_valid_until < TIMEZONE('utc', NOW());
    GET DIAGNOSTICS v_deleted_analyses = ROW_COUNT;
    
    -- Delete expired match scores
    DELETE FROM skill_match_scores
    WHERE score_valid_until < TIMEZONE('utc', NOW());
    GET DIAGNOSTICS v_deleted_scores = ROW_COUNT;
    
    RETURN QUERY SELECT v_deleted_analyses, v_deleted_scores;
END;
$$ LANGUAGE plpgsql;

-- 8. Add comments for documentation
COMMENT ON TABLE skill_analysis_cache_events IS 'Tracks cache invalidation events to monitor cache efficiency and debug issues.';
COMMENT ON TABLE skill_match_scores IS 'Denormalized table storing match scores for faster lookups. Cache expires after 30 days or when related data changes.';
COMMENT ON FUNCTION invalidate_skill_analysis_cache() IS 'Invalidates cached skill analysis when candidate skills change.';
COMMENT ON FUNCTION invalidate_job_skill_cache() IS 'Invalidates cached skill analysis when job skills change.';
COMMENT ON FUNCTION cleanup_expired_skill_cache() IS 'Removes expired cache entries to maintain database performance.';

-- 9. Create a view for cache statistics
CREATE OR REPLACE VIEW skill_analysis_cache_stats AS
SELECT 
    COUNT(*) as total_cached_analyses,
    SUM(CASE WHEN cache_valid_until > TIMEZONE('utc', NOW()) THEN 1 ELSE 0 END) as valid_cache_entries,
    SUM(CASE WHEN cache_valid_until < TIMEZONE('utc', NOW()) THEN 1 ELSE 0 END) as expired_cache_entries,
    SUM(cache_hit_count) as total_cache_hits,
    SUM(ai_call_count) as total_ai_calls,
    ROUND(100.0 * SUM(cache_hit_count) / NULLIF(SUM(ai_call_count), 0), 2) as cache_hit_rate_percent,
    ROUND(AVG(skill_match_percentage), 2) as avg_match_percentage,
    MIN(skill_match_percentage) as min_match_percentage,
    MAX(skill_match_percentage) as max_match_percentage
FROM job_skill_analysis;

COMMENT ON VIEW skill_analysis_cache_stats IS 'Provides aggregate statistics on skill analysis caching effectiveness.';

-- 10. Create a view for match score statistics
CREATE OR REPLACE VIEW skill_match_score_stats AS
SELECT 
    COUNT(*) as total_score_records,
    ROUND(AVG(overall_match_percentage), 2) as avg_overall_match,
    ROUND(AVG(required_skills_matched::NUMERIC / NULLIF(required_skills_total, 0) * 100), 2) as avg_required_match_percent,
    ROUND(AVG(preferred_skills_matched::NUMERIC / NULLIF(preferred_skills_total, 0) * 100), 2) as avg_preferred_match_percent,
    ROUND(AVG(nice_to_have_matched::NUMERIC / NULLIF(nice_to_have_total, 0) * 100), 2) as avg_nice_to_have_match_percent,
    MIN(overall_match_percentage) as min_overall_match,
    MAX(overall_match_percentage) as max_overall_match,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY overall_match_percentage) as median_match_percentage,
    COUNT(CASE WHEN score_valid_until > TIMEZONE('utc', NOW()) THEN 1 END) as valid_scores,
    COUNT(CASE WHEN score_valid_until < TIMEZONE('utc', NOW()) THEN 1 END) as expired_scores
FROM skill_match_scores;

COMMENT ON VIEW skill_match_score_stats IS 'Provides detailed statistics on match scores including percentile distributions.';
