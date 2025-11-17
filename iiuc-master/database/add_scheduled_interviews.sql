-- Add scheduled interview functionality to video_calls table

-- Add scheduled_at column for future interviews
ALTER TABLE video_calls 
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS scheduled_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS interview_title VARCHAR(255),
ADD COLUMN IF NOT EXISTS interview_description TEXT;

-- Update status enum to include 'scheduled'
-- Note: PostgreSQL doesn't support ALTER TYPE directly, so we need to handle this carefully
DO $$ 
BEGIN
    -- Check if 'scheduled' value already exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'scheduled' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'video_call_status')
    ) THEN
        -- Add new status if it doesn't exist (if using ENUM)
        -- For now, we'll use VARCHAR which is already in place
        NULL;
    END IF;
END $$;

-- Create index for scheduled interviews
CREATE INDEX IF NOT EXISTS idx_video_calls_scheduled_at ON video_calls(scheduled_at) 
WHERE scheduled_at IS NOT NULL;

-- Create index for faster lookups of upcoming interviews
CREATE INDEX IF NOT EXISTS idx_video_calls_upcoming ON video_calls(conversation_id, scheduled_at, status)
WHERE status IN ('scheduled', 'pending');

-- Add comment
COMMENT ON COLUMN video_calls.scheduled_at IS 'When the interview is scheduled for (NULL for immediate calls)';
COMMENT ON COLUMN video_calls.scheduled_by IS 'Who scheduled the interview';
COMMENT ON COLUMN video_calls.interview_title IS 'Title of the scheduled interview';
COMMENT ON COLUMN video_calls.interview_description IS 'Description or agenda for the interview';

