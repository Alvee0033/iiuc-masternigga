-- ============================================
-- COMBINED VIDEO CALLS MIGRATION
-- Creates video_calls table and adds scheduling
-- ============================================

-- Step 1: Create video_calls table
CREATE TABLE IF NOT EXISTS video_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  channel_name VARCHAR(255) NOT NULL,
  initiated_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'ongoing', 'completed', 'cancelled', 'scheduled'
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Step 2: Add scheduling columns
ALTER TABLE video_calls 
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS scheduled_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS interview_title VARCHAR(255),
ADD COLUMN IF NOT EXISTS interview_description TEXT;

-- Step 3: Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_video_calls_conversation_id ON video_calls(conversation_id);
CREATE INDEX IF NOT EXISTS idx_video_calls_initiated_by ON video_calls(initiated_by);
CREATE INDEX IF NOT EXISTS idx_video_calls_status ON video_calls(status);
CREATE INDEX IF NOT EXISTS idx_video_calls_started_at ON video_calls(started_at);
CREATE INDEX IF NOT EXISTS idx_video_calls_scheduled_at ON video_calls(scheduled_at) 
WHERE scheduled_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_video_calls_upcoming ON video_calls(conversation_id, scheduled_at, status)
WHERE status IN ('scheduled', 'pending');

-- Step 4: Add trigger to automatically update 'updated_at' timestamp
CREATE OR REPLACE FUNCTION update_video_calls_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  
  -- Calculate duration if call is being ended
  IF NEW.status = 'completed' AND NEW.ended_at IS NOT NULL AND NEW.started_at IS NOT NULL THEN
    NEW.duration_seconds = EXTRACT(EPOCH FROM (NEW.ended_at - NEW.started_at))::INTEGER;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_video_calls_updated_at
  BEFORE UPDATE ON video_calls
  FOR EACH ROW
  EXECUTE FUNCTION update_video_calls_updated_at();

-- Step 5: Enable RLS (Row Level Security)
ALTER TABLE video_calls ENABLE ROW LEVEL SECURITY;

-- Step 6: Add RLS Policies
-- Policy: Users can view video calls for their conversations
DROP POLICY IF EXISTS "Users can view their video calls" ON video_calls;
CREATE POLICY "Users can view their video calls"
  ON video_calls
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = video_calls.conversation_id
      AND (conversations.candidate_id = auth.uid() OR conversations.recruiter_id = auth.uid())
    )
  );

-- Policy: Users can create video calls for their conversations
DROP POLICY IF EXISTS "Users can create video calls" ON video_calls;
CREATE POLICY "Users can create video calls"
  ON video_calls
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = video_calls.conversation_id
      AND (conversations.candidate_id = auth.uid() OR conversations.recruiter_id = auth.uid())
    )
    AND initiated_by = auth.uid()
  );

-- Policy: Users can update video calls they're part of
DROP POLICY IF EXISTS "Users can update their video calls" ON video_calls;
CREATE POLICY "Users can update their video calls"
  ON video_calls
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = video_calls.conversation_id
      AND (conversations.candidate_id = auth.uid() OR conversations.recruiter_id = auth.uid())
    )
  );

-- Step 7: Add comments for documentation
COMMENT ON TABLE video_calls IS 'Stores video call records for interview conversations';
COMMENT ON COLUMN video_calls.channel_name IS 'Agora channel name for the video call';
COMMENT ON COLUMN video_calls.initiated_by IS 'User who started the call';
COMMENT ON COLUMN video_calls.status IS 'Call status: pending, ongoing, completed, cancelled, scheduled';
COMMENT ON COLUMN video_calls.duration_seconds IS 'Call duration in seconds, calculated automatically';
COMMENT ON COLUMN video_calls.scheduled_at IS 'When the interview is scheduled for (NULL for immediate calls)';
COMMENT ON COLUMN video_calls.scheduled_by IS 'Who scheduled the interview';
COMMENT ON COLUMN video_calls.interview_title IS 'Title of the scheduled interview';
COMMENT ON COLUMN video_calls.interview_description IS 'Description or agenda for the interview';
