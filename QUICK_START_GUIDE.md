# TaskZen Automated Scheduling - Quick Start Guide

## 🚀 Getting Started in 5 Minutes

### Step 1: Database Setup (Required)

1. Open your **Supabase Dashboard**: https://app.supabase.com
2. Navigate to: **SQL Editor** in the left sidebar
3. Click **"New Query"**
4. Copy and paste this SQL:

```sql
-- Create schedule_blocks table
CREATE TABLE schedule_blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    block_type TEXT NOT NULL CHECK (block_type IN ('class', 'meeting', 'break', 'personal', 'fixed')),
    day_of_week TEXT,
    description TEXT,
    recurring BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_schedule_blocks_user_id ON schedule_blocks(user_id);
CREATE INDEX idx_schedule_blocks_day ON schedule_blocks(day_of_week);

ALTER TABLE schedule_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own schedule blocks"
    ON schedule_blocks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own schedule blocks"
    ON schedule_blocks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own schedule blocks"
    ON schedule_blocks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own schedule blocks"
    ON schedule_blocks FOR DELETE USING (auth.uid() = user_id);

-- Create scheduled_tasks table
CREATE TABLE scheduled_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_title TEXT NOT NULL,
    task_priority INTEGER DEFAULT 3,
    task_duration INTEGER,
    scheduled_date DATE NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'skipped', 'moved')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_scheduled_tasks_user_id ON scheduled_tasks(user_id);
CREATE INDEX idx_scheduled_tasks_date ON scheduled_tasks(scheduled_date);
CREATE INDEX idx_scheduled_tasks_task_id ON scheduled_tasks(task_id);

ALTER TABLE scheduled_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own scheduled tasks"
    ON scheduled_tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own scheduled tasks"
    ON scheduled_tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own scheduled tasks"
    ON scheduled_tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own scheduled tasks"
    ON scheduled_tasks FOR DELETE USING (auth.uid() = user_id);
```

5. Click **"Run"** or press `Ctrl+Enter`
6. Verify success message appears

### Step 2: Restart Backend Server

```bash
# Navigate to backend directory
cd backend

# Kill existing uvicorn process (if running)
# Then restart:
uvicorn main:app --reload --port 8000
```

You should see:

```
INFO:     Started server process
INFO:     Application startup complete
INFO:     Uvicorn running on http://127.0.0.1:8000
```

### Step 3: Restart Frontend Server

```bash
# Navigate to frontend directory
cd frontend/taskzen

# Restart dev server
npm run dev
```

You should see:

```
  VITE v... ready in ...ms

  ➜  Local:   http://localhost:5173/
```

### Step 4: Test the Feature

1. **Open TaskZen**: Navigate to http://localhost:5173
2. **Sign in** with your existing account
3. **Click "Daily Schedule" tab** (new tab next to Tasks)
4. **Add a Schedule Block:**

   - Click "Add Block"
   - Title: "Morning Class"
   - Type: Class
   - Start: 09:00
   - End: 10:30
   - Day: Monday
   - Click "Save Block"

5. **Go back to Tasks tab:**

   - Create 2-3 tasks with:
     - Title: "Complete Assignment"
     - Duration: 60 minutes
     - Priority: 4 or 5
     - Deadline: Tomorrow

6. **Return to Daily Schedule tab:**

   - Select today's date (or tomorrow)
   - Click **"Auto-Schedule Tasks"** button
   - See magic happen! ✨

7. **View Results:**
   - Timeline shows your schedule blocks
   - Tasks are allocated to free time slots
   - High priority tasks scheduled first
   - Statistics show free time and scheduled tasks

---

## ✅ Verification Checklist

- [ ] Database tables created successfully
- [ ] Backend server running without errors
- [ ] Frontend loads without errors
- [ ] "Daily Schedule" tab visible in dashboard
- [ ] Can add schedule blocks
- [ ] Can create tasks with duration/priority
- [ ] "Auto-Schedule Tasks" button works
- [ ] Tasks appear in timeline after scheduling
- [ ] Can delete schedule blocks
- [ ] Statistics panel shows correct data

---

## 🎯 Quick Feature Test

**Scenario: Schedule Your Study Day**

1. **Add Schedule Blocks:**

   ```
   Breakfast:    07:00 - 08:00 (Break, Daily)
   CS Lecture:   09:00 - 10:30 (Class, Monday/Wednesday)
   Lunch:        12:00 - 13:00 (Break, Daily)
   Gym:          17:00 - 18:30 (Personal, Daily)
   Dinner:       19:00 - 20:00 (Break, Daily)
   ```

2. **Create Tasks:**

   ```
   Task 1: "Study Algorithms" - 90 min, Priority 5, Due tomorrow
   Task 2: "Read Chapter 5" - 60 min, Priority 4, Due tomorrow
   Task 3: "Email Professor" - 15 min, Priority 3, No deadline
   Task 4: "Code Practice" - 45 min, Priority 4, Due today
   ```

3. **Auto-Schedule** for today

4. **Expected Result:**
   ```
   06:00 - 07:00   Free Time (60 min)
   07:00 - 08:00   Breakfast
   08:00 - 09:00   "Code Practice" (45 min) [Priority 4, Due today]
   09:00 - 10:30   CS Lecture
   10:30 - 12:00   "Study Algorithms" (90 min) [Priority 5]
   12:00 - 13:00   Lunch
   13:00 - 14:00   "Read Chapter 5" (60 min) [Priority 4]
   14:00 - 17:00   Free Time (180 min)
   17:00 - 18:30   Gym
   18:30 - 19:00   "Email Professor" (15 min) [Priority 3]
   19:00 - 20:00   Dinner
   20:00 - 23:00   Free Time (180 min)
   ```

---

## 🐛 Troubleshooting

### "No free slots found"

**Solution:** Your schedule blocks might cover the entire day. Try:

- Adding fewer schedule blocks
- Reducing task durations
- Checking if tasks have realistic durations

### Backend error: "Table does not exist"

**Solution:** Database setup incomplete

- Verify Step 1 SQL ran successfully
- Check Supabase Table Editor for `schedule_blocks` and `scheduled_tasks`

### Frontend shows blank schedule

**Solution:**

- Open browser DevTools (F12)
- Check Console for errors
- Verify API calls to http://localhost:8000 are successful
- Check Network tab for failed requests

### Tasks not being scheduled

**Solution:**

- Ensure tasks have `duration_est` set
- Check task `status` is 'todo' or 'in_progress'
- Verify user is logged in
- Check backend logs for errors

### CORS errors

**Solution:**

- Backend should already have CORS configured for localhost:5173
- If issues persist, check `main.py` origins list

---

## 🎨 UI Overview

### Daily Schedule Tab Components:

1. **Header Section:**

   - Date selector
   - "Add Block" button

2. **Add Schedule Block Form** (when opened):

   - Title input
   - Block type dropdown (Class, Meeting, Break, etc.)
   - Start/End time pickers
   - Day of week selector
   - Description textarea

3. **Auto-Schedule Card** (Purple gradient):

   - Explanation text
   - "Auto-Schedule Tasks" button

4. **Timeline View** (Left panel):

   - Color-coded items:
     - Blue = Schedule blocks
     - Green = Scheduled tasks
     - Gray = Free time
   - Shows start/end times
   - Task priority badges
   - Delete buttons

5. **Statistics Panel** (Right top):

   - Free time in minutes
   - Number of scheduled tasks
   - Task time allocated
   - Number of free slots

6. **All Schedule Blocks** (Right bottom):
   - List of recurring blocks
   - Quick view of weekly schedule
   - Delete options

---

## 📚 Next Steps

Now that you have the scheduling feature running:

1. **Explore the algorithm:**

   - Open `backend/scheduler.py`
   - See how tasks are prioritized
   - Understand free slot detection

2. **Customize scoring:**

   - Modify `calculate_task_score()` weights
   - Adjust priority, deadline, status weights
   - Test different scoring strategies

3. **Enhance UI:**

   - Add drag-and-drop for tasks
   - Create week view
   - Add calendar visualization

4. **Read full documentation:**
   - `SCHEDULING_FEATURE_DOCUMENTATION.md` - Complete guide
   - `DATABASE_SCHEMA.md` - Database details

---

## 🆘 Still Having Issues?

1. **Check Logs:**

   ```bash
   # Backend logs (in terminal where uvicorn runs)
   # Look for errors or warnings

   # Frontend logs
   # Open browser DevTools → Console
   ```

2. **Verify Environment:**

   ```bash
   # Check .env file in backend/
   # Should have:
   SUPABASE_URL=your_url
   SUPABASE_KEY=your_key
   ```

3. **Test API Directly:**

   ```bash
   # Health check
   curl http://localhost:8000/health

   # Should return: {"status": "healthy", "supabase": "connected"}
   ```

4. **Database Check:**
   - Go to Supabase Dashboard → Table Editor
   - Verify `schedule_blocks` and `scheduled_tasks` exist
   - Check if RLS policies are enabled

---

## 🎉 Success!

You now have an intelligent task scheduling system that:

- ✅ Detects free time automatically
- ✅ Prioritizes urgent tasks
- ✅ Respects your schedule commitments
- ✅ Visualizes your entire day
- ✅ Adapts to your priorities

**Happy scheduling!** 🚀
