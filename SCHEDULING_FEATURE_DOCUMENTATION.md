# TaskZen Automated Daily Scheduling Feature

## Overview

This document provides a complete guide to the intelligent automated daily scheduling feature added to TaskZen. This feature allows users to:

1. Define their daily schedule (classes, meetings, breaks, etc.)
2. Automatically allocate tasks into free time slots
3. Prioritize tasks based on urgency, deadline, and priority level
4. Visualize their complete daily timeline
5. Get notifications when tasks cannot be scheduled

---

## 🏗️ System Architecture

### Backend Components

#### 1. **models.py**

Pydantic models for request/response validation:

- `Task` - Task CRUD model
- `TaskUpdate` - Partial update model
- `ScheduleBlock` - Fixed schedule commitments
- `ScheduleBlockCreate` - Create schedule blocks
- `ScheduledTask` - Tasks allocated to time slots
- `AutoScheduleRequest` - Auto-schedule input
- `AutoScheduleResponse` - Auto-schedule results
- `DailyScheduleView` - Complete daily view

#### 2. **scheduler.py**

Core scheduling algorithm implementation:

**Classes:**

- `TimeSlot` - Represents a time period with start/end times
- `TaskScheduler` - Main scheduling engine

**Key Methods:**

- `get_free_slots()` - Identifies available time blocks
- `calculate_task_score()` - Prioritizes tasks using weighted scoring
- `schedule_tasks()` - Greedy allocation algorithm
- `get_daily_schedule_view()` - Generates complete timeline

**Scheduling Algorithm:**

```
1. Parse work hours (default: 6:00 AM - 11:00 PM)
2. Collect all occupied slots (schedule blocks + already scheduled tasks)
3. Sort occupied slots by start time
4. Identify gaps between occupied slots as free slots
5. Calculate priority score for each task:
   - Priority level (1-5): 0-50 points
   - Deadline proximity: 0-30 points
   - Status (in_progress/todo): 0-10 points
   - Duration: 0-10 points
6. Sort tasks by score (highest first)
7. Greedily allocate tasks to first-fit free slots
8. Add buffer time (5 min) between tasks
9. Return scheduled and unscheduled tasks
```

#### 3. **main.py - New Endpoints**

**Schedule Block Management:**

- `GET /schedule-blocks?user_id={id}` - Get user's schedule blocks
- `POST /schedule-blocks` - Create new schedule block
- `DELETE /schedule-blocks/{block_id}` - Delete schedule block

**Scheduled Tasks:**

- `GET /scheduled-tasks?user_id={id}&date={YYYY-MM-DD}` - Get scheduled tasks
- `DELETE /scheduled-tasks/{id}` - Remove from schedule

**Auto-Scheduling:**

- `POST /auto-schedule` - Trigger intelligent scheduling

  ```json
  {
    "user_id": "uuid",
    "target_date": "2025-10-15",
    "task_ids": ["uuid1", "uuid2"] // optional
  }
  ```

  Returns:

  ```json
  {
    "success": true,
    "message": "Successfully scheduled 5 tasks...",
    "scheduled_tasks": [...],
    "unscheduled_tasks": [...],
    "total_scheduled": 5,
    "total_unscheduled": 1
  }
  ```

- `GET /daily-schedule/{user_id}/{date}` - Complete daily view
  Returns timeline with all blocks, tasks, and free slots

**Task Updates:**

- `PUT /tasks/{task_id}` - Update task (now implemented for status changes)

### Frontend Components

#### 1. **ScheduleManager.jsx**

New component for schedule management:

**Features:**

- Date selector for viewing different days
- Add/delete schedule blocks (classes, meetings, etc.)
- One-click auto-schedule button
- Visual timeline showing:
  - Fixed schedule blocks (color-coded by type)
  - Scheduled tasks (green)
  - Free time slots (gray)
- Statistics panel:
  - Total free time
  - Number of scheduled tasks
  - Task time allocation
  - Number of free slots
- List of all recurring schedule blocks

**State Management:**

- `scheduleBlocks` - User's fixed commitments
- `dailyView` - Complete day timeline
- `selectedDate` - Currently viewed date
- `newBlock` - Form state for adding blocks

#### 2. **Dashboard.jsx - Enhanced**

Updated with:

- Tab navigation (Tasks / Daily Schedule)
- Integration of ScheduleManager component
- Fixed task status update (now uses PUT endpoint)

---

## 🗄️ Database Schema

### New Tables

#### schedule_blocks

```sql
- id (UUID, PK)
- user_id (UUID, FK to auth.users)
- title (TEXT) - e.g., "Math Class"
- start_time (TEXT) - "HH:MM" format
- end_time (TEXT) - "HH:MM" format
- block_type (TEXT) - 'class', 'meeting', 'break', 'personal', 'fixed'
- day_of_week (TEXT) - 'monday', 'tuesday', ..., 'sunday', 'daily'
- description (TEXT, optional)
- recurring (BOOLEAN) - applies to all weeks
- created_at, updated_at (TIMESTAMP)
```

#### scheduled_tasks

```sql
- id (UUID, PK)
- task_id (UUID, FK to tasks)
- user_id (UUID, FK to auth.users)
- task_title (TEXT) - denormalized for quick display
- task_priority (INTEGER)
- task_duration (INTEGER) - in minutes
- scheduled_date (DATE)
- start_time (TEXT) - "HH:MM"
- end_time (TEXT) - "HH:MM"
- status (TEXT) - 'scheduled', 'completed', 'skipped', 'moved'
- created_at, updated_at (TIMESTAMP)
```

### Row Level Security (RLS)

Both tables have RLS policies ensuring users can only:

- View their own data
- Insert their own data
- Update their own data
- Delete their own data

See `DATABASE_SCHEMA.md` for complete SQL setup.

---

## 📊 Algorithm Details

### Task Priority Scoring

The scheduler uses a weighted scoring system to determine task priority:

```python
def calculate_task_score(task, current_time):
    score = 0.0

    # 1. Priority Level (0-50 points)
    priority = task.priority  # 1-5
    score += priority * 10

    # 2. Deadline Proximity (0-30 points)
    if deadline exists:
        if overdue: +30 points
        elif < 24 hours: +25 points
        elif < 72 hours: +15 points
        else: +5 points

    # 3. Status (0-10 points)
    if status == 'in_progress': +10 points
    elif status == 'todo': +5 points

    # 4. Duration (0-10 points)
    if duration >= 120 min: +10 points
    elif duration >= 60 min: +7 points
    else: +3 points

    return score
```

**Example Scores:**

- Critical task (priority=5), due in 12 hours, in_progress, 90 min: 50+25+10+7 = **92 points**
- Medium task (priority=3), due in 2 days, todo, 30 min: 30+15+5+3 = **53 points**
- Low task (priority=2), no deadline, todo, 45 min: 20+0+5+3 = **28 points**

### Free Slot Detection

```
Input:
- Work hours: 06:00 - 23:00
- Schedule blocks: [09:00-10:30 Class, 12:00-13:00 Lunch, 14:00-15:00 Meeting]
- Already scheduled: [10:30-11:00 Task A]

Algorithm:
1. Merge all occupied slots: [09:00-10:30, 10:30-11:00, 12:00-13:00, 14:00-15:00]
2. Find gaps:
   - 06:00-09:00 (180 min) ✓
   - 11:00-12:00 (60 min) ✓
   - 13:00-14:00 (60 min) ✓
   - 15:00-23:00 (480 min) ✓
3. Filter slots >= min_task_duration (15 min)

Output: 4 free slots totaling 780 minutes
```

### Task Allocation

**Greedy First-Fit Algorithm:**

```
For each task (sorted by priority score, high to low):
    For each free slot (sorted by start time):
        If task_duration + buffer <= slot_duration:
            Allocate task to slot
            Update slot (reduce available time)
            Break
    If no slot found:
        Add to unscheduled list
```

**Constraints:**

- Minimum task duration: 15 minutes
- Buffer between tasks: 5 minutes
- No overlapping with schedule blocks
- No overlapping with other scheduled tasks

---

## 🎯 Usage Examples

### 1. Setting Up Daily Schedule

```javascript
// Add a recurring class
POST /schedule-blocks
{
  "user_id": "user-uuid",
  "title": "Data Structures",
  "start_time": "09:00",
  "end_time": "10:30",
  "block_type": "class",
  "day_of_week": "monday",
  "recurring": true
}

// Add daily lunch break
POST /schedule-blocks
{
  "user_id": "user-uuid",
  "title": "Lunch Break",
  "start_time": "12:00",
  "end_time": "13:00",
  "block_type": "break",
  "day_of_week": "daily",
  "recurring": true
}
```

### 2. Auto-Scheduling Tasks

```javascript
// Schedule all pending tasks for tomorrow
POST /auto-schedule
{
  "user_id": "user-uuid",
  "target_date": "2025-10-15"
}

// Schedule specific tasks
POST /auto-schedule
{
  "user_id": "user-uuid",
  "target_date": "2025-10-15",
  "task_ids": ["task-uuid-1", "task-uuid-2"]
}
```

### 3. Viewing Daily Schedule

```javascript
// Get complete timeline for a date
GET /daily-schedule/user-uuid/2025-10-15

// Response includes:
{
  "date": "2025-10-15",
  "timeline": [
    {
      "type": "free",
      "title": "Free Time",
      "start_time": "06:00",
      "end_time": "09:00",
      "duration_minutes": 180
    },
    {
      "type": "block",
      "title": "Data Structures",
      "start_time": "09:00",
      "end_time": "10:30",
      "block_type": "class"
    },
    {
      "type": "task",
      "title": "Complete Assignment 3",
      "task_id": "uuid",
      "start_time": "10:30",
      "end_time": "11:30",
      "priority": 5
    },
    // ... more items
  ],
  "statistics": {
    "total_free_minutes": 420,
    "total_scheduled_minutes": 180,
    "num_scheduled_tasks": 6,
    "num_free_slots": 4
  }
}
```

---

## 🚀 Deployment & Testing

### Setup Steps

1. **Backend Setup:**

   ```bash
   cd backend
   # Models and scheduler are already created
   # Restart FastAPI server
   uvicorn main:app --reload
   ```

2. **Database Setup:**

   - Follow instructions in `DATABASE_SCHEMA.md`
   - Run SQL scripts in Supabase dashboard
   - Verify tables and RLS policies

3. **Frontend Setup:**
   ```bash
   cd frontend/taskzen
   # ScheduleManager component is already created
   # Restart React dev server
   npm run dev
   ```

### Testing Checklist

- [ ] Create schedule blocks via UI
- [ ] Verify blocks appear in database
- [ ] Create tasks with deadlines and priorities
- [ ] Click "Auto-Schedule Tasks" button
- [ ] Verify tasks are allocated to free slots
- [ ] Check timeline visualization
- [ ] Verify high-priority tasks scheduled first
- [ ] Test with no free time (should show unscheduled)
- [ ] Delete schedule blocks and tasks
- [ ] Test different dates
- [ ] Verify RLS (users can't see others' schedules)

### API Testing (curl)

```bash
# Health check
curl http://localhost:8000/health

# Get schedule blocks
curl "http://localhost:8000/schedule-blocks?user_id=YOUR_USER_ID"

# Create schedule block
curl -X POST http://localhost:8000/schedule-blocks \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "YOUR_USER_ID",
    "title": "Morning Meeting",
    "start_time": "09:00",
    "end_time": "10:00",
    "block_type": "meeting",
    "day_of_week": "monday",
    "recurring": true
  }'

# Auto-schedule
curl -X POST http://localhost:8000/auto-schedule \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "YOUR_USER_ID",
    "target_date": "2025-10-15"
  }'

# Get daily schedule
curl "http://localhost:8000/daily-schedule/YOUR_USER_ID/2025-10-15"
```

---

## 📈 Future Enhancements

### Potential Improvements

1. **Smart Rescheduling:**

   - Automatically suggest moving tasks to next day if no space
   - Learn from user patterns (best time for different task types)

2. **Task Dependencies:**

   - Support "Task B must come after Task A"
   - Group related tasks together

3. **Energy-Based Scheduling:**

   - Consider user's energy levels (mood tracking)
   - Schedule cognitively demanding tasks during high-energy periods

4. **Recurring Tasks:**

   - Support daily/weekly recurring tasks
   - Auto-generate task instances

5. **Notifications:**

   - Remind users before scheduled tasks
   - Alert when schedule changes

6. **Calendar Integration:**

   - Import from Google Calendar / Outlook
   - Export scheduled tasks to external calendars

7. **Analytics:**

   - Track scheduling effectiveness
   - Show completion rates by time of day
   - Identify optimal scheduling patterns

8. **Conflict Resolution:**

   - Detect and alert on schedule conflicts
   - Suggest alternative times

9. **Mobile App:**

   - React Native version
   - Push notifications

10. **AI Enhancements:**
    - Use ML to predict task duration
    - Learn user preferences over time
    - Suggest optimal task order

---

## 🐛 Troubleshooting

### Common Issues

**1. "No free slots found"**

- Check if schedule blocks cover entire day
- Reduce task durations
- Extend work hours (modify `work_start` and `work_end`)

**2. High-priority tasks not scheduled first**

- Verify task has deadline set
- Check priority value (1-5)
- Review scoring algorithm

**3. Tasks overlapping**

- Should not happen - report as bug
- Check buffer_time setting

**4. Database errors**

- Verify tables created with correct schema
- Check RLS policies are active
- Ensure user_id matches auth.users

**5. Frontend not showing schedule**

- Check API endpoints returning data
- Verify CORS configuration
- Check browser console for errors

### Debug Mode

Enable verbose logging:

```python
# In main.py
logging.basicConfig(level=logging.DEBUG)
```

---

## 📄 API Reference Summary

| Endpoint                        | Method | Description          |
| ------------------------------- | ------ | -------------------- |
| `/tasks`                        | GET    | List user tasks      |
| `/tasks`                        | POST   | Create task          |
| `/tasks/{id}`                   | PUT    | Update task          |
| `/tasks/{id}`                   | DELETE | Delete task          |
| `/schedule-blocks`              | GET    | List schedule blocks |
| `/schedule-blocks`              | POST   | Create block         |
| `/schedule-blocks/{id}`         | DELETE | Delete block         |
| `/scheduled-tasks`              | GET    | List scheduled tasks |
| `/scheduled-tasks/{id}`         | DELETE | Remove from schedule |
| `/auto-schedule`                | POST   | Auto-schedule tasks  |
| `/daily-schedule/{user}/{date}` | GET    | Complete daily view  |
| `/health`                       | GET    | Health check         |

---

## 👥 Contributing

To extend this feature:

1. **Backend changes:**

   - Modify scoring weights in `scheduler.py`
   - Add new endpoints in `main.py`
   - Update models in `models.py`

2. **Frontend changes:**

   - Enhance UI in `ScheduleManager.jsx`
   - Add visualization components
   - Integrate with Dashboard

3. **Database changes:**
   - Add migrations for schema updates
   - Update RLS policies as needed

---

## 📝 License & Credits

Part of TaskZen - A full-stack task management application
Built with FastAPI, React, and Supabase
