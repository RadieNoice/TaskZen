# TaskZen Database Schema - Supabase Setup

This document outlines the required database schema changes for the automated daily scheduling feature.

## New Tables Required

### 1. schedule_blocks

Stores user's fixed schedule commitments (classes, meetings, breaks, etc.)

```sql
CREATE TABLE schedule_blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    start_time TEXT NOT NULL,  -- Format: "HH:MM" or ISO datetime
    end_time TEXT NOT NULL,    -- Format: "HH:MM" or ISO datetime
    block_type TEXT NOT NULL CHECK (block_type IN ('class', 'meeting', 'break', 'personal', 'fixed')),
    day_of_week TEXT,          -- 'monday', 'tuesday', ..., 'sunday', or 'daily'
    description TEXT,
    recurring BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX idx_schedule_blocks_user_id ON schedule_blocks(user_id);
CREATE INDEX idx_schedule_blocks_day ON schedule_blocks(day_of_week);

-- Enable Row Level Security
ALTER TABLE schedule_blocks ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own schedule blocks"
    ON schedule_blocks FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own schedule blocks"
    ON schedule_blocks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own schedule blocks"
    ON schedule_blocks FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own schedule blocks"
    ON schedule_blocks FOR DELETE
    USING (auth.uid() = user_id);
```

### 2. scheduled_tasks

Stores tasks that have been allocated to specific time slots

```sql
CREATE TABLE scheduled_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_title TEXT NOT NULL,
    task_priority INTEGER DEFAULT 3,
    task_duration INTEGER,  -- in minutes
    scheduled_date DATE NOT NULL,
    start_time TEXT NOT NULL,  -- Format: "HH:MM"
    end_time TEXT NOT NULL,    -- Format: "HH:MM"
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'skipped', 'moved')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_scheduled_tasks_user_id ON scheduled_tasks(user_id);
CREATE INDEX idx_scheduled_tasks_date ON scheduled_tasks(scheduled_date);
CREATE INDEX idx_scheduled_tasks_task_id ON scheduled_tasks(task_id);

-- Enable Row Level Security
ALTER TABLE scheduled_tasks ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own scheduled tasks"
    ON scheduled_tasks FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own scheduled tasks"
    ON scheduled_tasks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own scheduled tasks"
    ON scheduled_tasks FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own scheduled tasks"
    ON scheduled_tasks FOR DELETE
    USING (auth.uid() = user_id);
```

## Existing Table Modifications

### tasks table (if not already present)

Ensure the tasks table has these columns:

```sql
-- Check if columns exist and add if needed
ALTER TABLE tasks
    ADD COLUMN IF NOT EXISTS duration_est INTEGER,  -- estimated duration in minutes
    ADD COLUMN IF NOT EXISTS deadline TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 3 CHECK (priority >= 1 AND priority <= 5),
    ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done', 'skipped')),
    ADD COLUMN IF NOT EXISTS mood_before TEXT;
```

## Setup Instructions

### Option 1: Using Supabase Dashboard

1. Open your Supabase project dashboard
2. Navigate to the SQL Editor
3. Copy and paste the SQL statements above
4. Execute them one by one (or all together)
5. Verify tables are created in the Table Editor

### Option 2: Using Supabase CLI

```bash
# Create a new migration file
supabase migration new add_scheduling_tables

# Add the SQL statements to the generated migration file
# Then apply migrations
supabase db push
```

### Option 3: Using API (Automated Script)

Create a file `setup_database.py` in the backend folder:

```python
from supabase import create_client
import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")  # Need service role key

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# Execute the SQL from above
# Note: You'll need the service role key for this
```

## Verification

After creating the tables, verify by running:

```sql
-- Check if tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('schedule_blocks', 'scheduled_tasks');

-- Check RLS policies
SELECT tablename, policyname
FROM pg_policies
WHERE tablename IN ('schedule_blocks', 'scheduled_tasks');
```

## Sample Data (Optional - For Testing)

```sql
-- Insert sample schedule blocks
INSERT INTO schedule_blocks (user_id, title, start_time, end_time, block_type, day_of_week)
VALUES
    ('YOUR_USER_ID', 'Morning Workout', '06:00', '07:00', 'personal', 'daily'),
    ('YOUR_USER_ID', 'Breakfast', '07:00', '08:00', 'break', 'daily'),
    ('YOUR_USER_ID', 'CS 101 Lecture', '09:00', '10:30', 'class', 'monday'),
    ('YOUR_USER_ID', 'CS 101 Lecture', '09:00', '10:30', 'class', 'wednesday'),
    ('YOUR_USER_ID', 'CS 101 Lecture', '09:00', '10:30', 'class', 'friday'),
    ('YOUR_USER_ID', 'Lunch Break', '12:00', '13:00', 'break', 'daily'),
    ('YOUR_USER_ID', 'Team Meeting', '14:00', '15:00', 'meeting', 'tuesday');
```

## Notes

- All times are stored as strings in "HH:MM" format for simplicity
- The `day_of_week` field uses lowercase values: 'monday', 'tuesday', etc.
- Use 'daily' for blocks that occur every day
- The scheduling algorithm uses these blocks to find free time slots
- Tasks can only be auto-scheduled into free slots that don't overlap with schedule blocks
