"""
Pydantic models for TaskZen API
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, time


class Task(BaseModel):
    """Task model for CRUD operations"""
    user_id: str
    title: str
    description: Optional[str] = None
    duration_est: Optional[int] = None  # in minutes
    deadline: Optional[str] = None
    priority: Optional[int] = Field(default=3, ge=1, le=5)
    status: Optional[str] = "todo"
    mood_before: Optional[str] = None
    

class TaskUpdate(BaseModel):
    """Model for updating task fields"""
    title: Optional[str] = None
    description: Optional[str] = None
    duration_est: Optional[int] = None
    deadline: Optional[str] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    status: Optional[str] = None
    mood_before: Optional[str] = None


class ScheduleBlock(BaseModel):
    """Represents a time block in user's daily schedule"""
    user_id: str
    title: str
    start_time: str  # Format: "HH:MM" or datetime string
    end_time: str    # Format: "HH:MM" or datetime string
    block_type: str  # "class", "meeting", "break", "personal", "fixed"
    day_of_week: Optional[str] = None  # "monday", "tuesday", etc. or "daily"
    description: Optional[str] = None
    recurring: bool = True  # If true, applies to all weeks


class ScheduleBlockCreate(BaseModel):
    """Model for creating schedule blocks"""
    user_id: str
    title: str
    start_time: str
    end_time: str
    block_type: str = "fixed"
    day_of_week: Optional[str] = "daily"
    description: Optional[str] = None
    recurring: bool = True


class ScheduledTask(BaseModel):
    """Represents a task that has been scheduled into a time slot"""
    task_id: str
    user_id: str
    scheduled_date: str  # Date for which this is scheduled
    start_time: str      # When to start this task
    end_time: str        # When this task should end
    status: str = "scheduled"  # scheduled, completed, skipped, moved


class AutoScheduleRequest(BaseModel):
    """Request model for auto-scheduling tasks"""
    user_id: str
    target_date: str  # Date to schedule tasks for (YYYY-MM-DD)
    task_ids: Optional[List[str]] = None  # Specific tasks to schedule, or None for all pending


class AutoScheduleResponse(BaseModel):
    """Response from auto-scheduling"""
    success: bool
    message: str
    scheduled_tasks: List[dict]
    unscheduled_tasks: List[dict] = []  # Tasks that couldn't be scheduled
    total_scheduled: int
    total_unscheduled: int


class DailyScheduleView(BaseModel):
    """Complete view of a day's schedule with fixed blocks and scheduled tasks"""
    date: str
    schedule_blocks: List[dict]
    scheduled_tasks: List[dict]
    free_slots: List[dict]
