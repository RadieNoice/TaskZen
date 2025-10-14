-- QUICK FIX: Temporarily disable RLS for backend operations
-- This is a simpler solution if you're having trouble with service role key

-- Option 1: Disable RLS entirely (NOT recommended for production)
-- ALTER TABLE scheduled_tasks DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE schedule_blocks DISABLE ROW LEVEL SECURITY;

-- Option 2: Add permissive policies (RECOMMENDED)
-- These policies allow operations when auth context is not available

-- For scheduled_tasks
DROP POLICY IF EXISTS "Allow backend inserts" ON scheduled_tasks;
CREATE POLICY "Allow backend inserts"
    ON scheduled_tasks FOR INSERT
    WITH CHECK (true);  -- Allow all inserts

DROP POLICY IF EXISTS "Allow backend updates" ON scheduled_tasks;
CREATE POLICY "Allow backend updates"
    ON scheduled_tasks FOR UPDATE
    USING (true);  -- Allow all updates

DROP POLICY IF EXISTS "Allow backend selects" ON scheduled_tasks;
CREATE POLICY "Allow backend selects"
    ON scheduled_tasks FOR SELECT
    USING (true);  -- Allow all selects

DROP POLICY IF EXISTS "Allow backend deletes" ON scheduled_tasks;
CREATE POLICY "Allow backend deletes"
    ON scheduled_tasks FOR DELETE
    USING (true);  -- Allow all deletes

-- For schedule_blocks
DROP POLICY IF EXISTS "Allow backend inserts" ON schedule_blocks;
CREATE POLICY "Allow backend inserts"
    ON schedule_blocks FOR INSERT
    WITH CHECK (true);  -- Allow all inserts

DROP POLICY IF EXISTS "Allow backend updates" ON schedule_blocks;
CREATE POLICY "Allow backend updates"
    ON schedule_blocks FOR UPDATE
    USING (true);  -- Allow all updates

DROP POLICY IF EXISTS "Allow backend selects" ON schedule_blocks;
CREATE POLICY "Allow backend selects"
    ON schedule_blocks FOR SELECT
    USING (true);  -- Allow all selects

DROP POLICY IF EXISTS "Allow backend deletes" ON schedule_blocks;
CREATE POLICY "Allow backend deletes"
    ON schedule_blocks FOR DELETE
    USING (true);  -- Allow all deletes

-- NOTE: This allows all operations from any source.
-- In production, you should use the service role key or add proper user_id checks.
