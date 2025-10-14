"""
Task Scheduling Algorithm for TaskZen

This module implements an intelligent scheduling algorithm that:
1. Detects free time slots in a user's daily schedule
2. Prioritizes tasks by priority level and deadline proximity
3. Allocates tasks to optimal time slots
4. Avoids overlaps with existing commitments
"""

from datetime import datetime, timedelta, time as dt_time
from typing import List, Dict, Tuple, Optional
import logging

logger = logging.getLogger(__name__)


class TimeSlot:
    """Represents a time slot in the schedule"""
    def __init__(self, start: datetime, end: datetime, slot_type: str = "free"):
        self.start = start
        self.end = end
        self.slot_type = slot_type  # "free", "occupied", "task"
        self.duration_minutes = int((end - start).total_seconds() / 60)
    
    def __repr__(self):
        return f"TimeSlot({self.start.strftime('%H:%M')}-{self.end.strftime('%H:%M')}, {self.duration_minutes}min, {self.slot_type})"
    
    def overlaps_with(self, other: 'TimeSlot') -> bool:
        """Check if this slot overlaps with another"""
        return (self.start < other.end) and (self.end > other.start)
    
    def can_fit(self, duration_minutes: int) -> bool:
        """Check if a task of given duration can fit in this slot"""
        return self.duration_minutes >= duration_minutes


class TaskScheduler:
    """Intelligent task scheduling engine"""
    
    def __init__(self):
        self.min_task_duration = 15  # Minimum task duration in minutes
        self.default_task_duration = 30  # Default if not specified
        self.buffer_time = 5  # Buffer between tasks in minutes
    
    def parse_time(self, time_str: str, date_str: str) -> datetime:
        """Parse time string into datetime object"""
        try:
            # Try parsing full datetime first
            return datetime.fromisoformat(time_str.replace('Z', '+00:00'))
        except:
            # Parse as time only and combine with date
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
            time_obj = datetime.strptime(time_str, "%H:%M").time()
            return datetime.combine(target_date, time_obj)
    
    def get_free_slots(
        self, 
        schedule_blocks: List[Dict], 
        scheduled_tasks: List[Dict],
        target_date: str,
        work_start: str = "06:00",
        work_end: str = "23:00"
    ) -> List[TimeSlot]:
        """
        Identify free time slots by removing occupied blocks from the work day.
        
        Args:
            schedule_blocks: Fixed schedule blocks (classes, meetings, etc.)
            scheduled_tasks: Tasks already scheduled for this day
            target_date: Date to analyze (YYYY-MM-DD)
            work_start: Start of schedulable time (HH:MM)
            work_end: End of schedulable time (HH:MM)
        
        Returns:
            List of free TimeSlot objects
        """
        # Parse work hours
        day_start = self.parse_time(work_start, target_date)
        day_end = self.parse_time(work_end, target_date)
        
        # Collect all occupied slots
        occupied_slots = []
        
        # Add schedule blocks
        for block in schedule_blocks:
            try:
                start = self.parse_time(block['start_time'], target_date)
                end = self.parse_time(block['end_time'], target_date)
                occupied_slots.append(TimeSlot(start, end, "occupied"))
            except Exception as e:
                logger.warning(f"Failed to parse schedule block: {e}")
                continue
        
        # Add already scheduled tasks
        for task in scheduled_tasks:
            try:
                start = self.parse_time(task['start_time'], target_date)
                end = self.parse_time(task['end_time'], target_date)
                occupied_slots.append(TimeSlot(start, end, "task"))
            except Exception as e:
                logger.warning(f"Failed to parse scheduled task: {e}")
                continue
        
        # Sort occupied slots by start time
        occupied_slots.sort(key=lambda x: x.start)
        
        # Find free slots between occupied ones
        free_slots = []
        current_time = day_start
        
        for occupied in occupied_slots:
            # If there's a gap before this occupied slot
            if current_time < occupied.start:
                gap_duration = int((occupied.start - current_time).total_seconds() / 60)
                if gap_duration >= self.min_task_duration:
                    free_slots.append(TimeSlot(current_time, occupied.start, "free"))
            
            # Move current time to end of occupied slot
            current_time = max(current_time, occupied.end)
        
        # Add remaining time at end of day
        if current_time < day_end:
            gap_duration = int((day_end - current_time).total_seconds() / 60)
            if gap_duration >= self.min_task_duration:
                free_slots.append(TimeSlot(current_time, day_end, "free"))
        
        return free_slots
    
    def calculate_task_score(self, task: Dict, current_time: datetime) -> float:
        """
        Calculate priority score for a task. Higher score = higher priority.
        
        Factors:
        - Task priority (1-5)
        - Deadline proximity
        - Status (in_progress > todo) - IN_PROGRESS TASKS GET PRIORITY
        - Duration (prefer scheduling longer tasks first)
        """
        score = 0.0
        
        # Priority contribution (0-50 points)
        # Handle None values explicitly
        priority = task.get('priority')
        if priority is None or not isinstance(priority, (int, float)):
            priority = 3
        score += priority * 10
        
        # Deadline proximity (0-30 points)
        deadline = task.get('deadline')
        if deadline:
            try:
                deadline_dt = datetime.fromisoformat(deadline.replace('Z', '+00:00'))
                time_until_deadline = (deadline_dt - current_time).total_seconds() / 3600  # hours
                
                if time_until_deadline < 0:
                    # Overdue - highest priority
                    score += 30
                elif time_until_deadline < 24:
                    # Due within 24 hours
                    score += 25
                elif time_until_deadline < 72:
                    # Due within 3 days
                    score += 15
                else:
                    # Further out
                    score += 5
            except:
                pass
        
        # Status contribution (0-15 points)
        # IN_PROGRESS tasks get higher priority than TODO
        status = task.get('status', 'todo')
        if status == 'in_progress':
            score += 15  # Highest priority - tasks already started
        elif status == 'todo':
            score += 5   # Lower priority - not yet started
        # 'done' and 'skipped' should never reach here (filtered out)
        
        # Duration contribution (0-10 points) - prefer longer tasks earlier
        # Handle None values explicitly
        duration = task.get('duration_est')
        if duration is None or not isinstance(duration, (int, float)):
            duration = self.default_task_duration
        
        if duration >= 120:  # 2+ hours
            score += 10
        elif duration >= 60:  # 1+ hour
            score += 7
        else:
            score += 3
        
        return score
    
    def schedule_tasks(
        self,
        tasks: List[Dict],
        free_slots: List[TimeSlot],
        target_date: str
    ) -> Tuple[List[Dict], List[Dict]]:
        """
        Schedule tasks into available free slots using priority-based greedy algorithm.
        
        Priority Order:
        1. In-Progress tasks (status='in_progress') - highest priority
        2. Todo tasks (status='todo') - lower priority
        3. Within each group, sorted by: priority, deadline, duration
        
        Args:
            tasks: List of tasks to schedule
            free_slots: Available time slots
            target_date: Target date for scheduling
        
        Returns:
            Tuple of (scheduled_tasks, unscheduled_tasks)
        """
        # Filter tasks that need scheduling - ONLY todo and in_progress
        schedulable_tasks = [
            t for t in tasks 
            if t.get('status') in ['todo', 'in_progress']
        ]
        
        logger.info(f"Filtering tasks by status: {len(tasks)} total -> {len(schedulable_tasks)} schedulable")
        
        # Separate in_progress and todo tasks for priority handling
        in_progress_tasks = [t for t in schedulable_tasks if t.get('status') == 'in_progress']
        todo_tasks = [t for t in schedulable_tasks if t.get('status') == 'todo']
        
        logger.info(f"Status breakdown: {len(in_progress_tasks)} in_progress, {len(todo_tasks)} todo")
        
        # Calculate scores for all tasks
        current_time = datetime.now()
        for task in schedulable_tasks:
            task['_score'] = self.calculate_task_score(task, current_time)
        
        # Sort by score (descending) - in_progress tasks will naturally rank higher
        schedulable_tasks.sort(key=lambda x: x['_score'], reverse=True)
        
        scheduled = []
        unscheduled = []
        
        # Make a working copy of free slots
        available_slots = free_slots.copy()
        
        for task in schedulable_tasks:
            # Handle None values for duration_est
            task_duration = task.get('duration_est')
            if task_duration is None or not isinstance(task_duration, (int, float)):
                task_duration = self.default_task_duration
            
            # Ensure task_duration is positive
            task_duration = max(task_duration, self.min_task_duration)
            
            # Find the best slot for this task
            best_slot_idx = None
            for idx, slot in enumerate(available_slots):
                if slot.can_fit(task_duration + self.buffer_time):
                    best_slot_idx = idx
                    break
            
            if best_slot_idx is not None:
                # Schedule the task in this slot
                slot = available_slots[best_slot_idx]
                
                task_start = slot.start
                task_end = task_start + timedelta(minutes=task_duration)
                
                # Handle None values for priority
                task_priority = task.get('priority')
                if task_priority is None or not isinstance(task_priority, (int, float)):
                    task_priority = 3
                
                scheduled_task = {
                    'task_id': task['id'],
                    'user_id': task['user_id'],
                    'task_title': task['title'],
                    'task_priority': task_priority,
                    'task_duration': task_duration,
                    'scheduled_date': target_date,
                    'start_time': task_start.strftime('%H:%M'),
                    'end_time': task_end.strftime('%H:%M'),
                    'status': 'scheduled'
                }
                
                scheduled.append(scheduled_task)
                
                # Update the available slot
                remaining_start = task_end + timedelta(minutes=self.buffer_time)
                if remaining_start < slot.end:
                    # Create a new slot with remaining time
                    available_slots[best_slot_idx] = TimeSlot(remaining_start, slot.end, "free")
                else:
                    # Slot is fully used
                    available_slots.pop(best_slot_idx)
            else:
                # Couldn't find a slot for this task
                unscheduled.append({
                    'task_id': task['id'],
                    'task_title': task['title'],
                    'task_duration': task_duration,
                    'reason': 'No available time slot'
                })
        
        return scheduled, unscheduled
    
    def get_daily_schedule_view(
        self,
        schedule_blocks: List[Dict],
        scheduled_tasks: List[Dict],
        target_date: str
    ) -> Dict:
        """
        Generate a complete view of the day's schedule.
        
        Returns:
            Dictionary with timeline view and statistics
        """
        free_slots = self.get_free_slots(schedule_blocks, scheduled_tasks, target_date)
        
        # Combine all items for timeline
        timeline = []
        
        # Add schedule blocks
        for block in schedule_blocks:
            timeline.append({
                'type': 'block',
                'title': block['title'],
                'start_time': block['start_time'],
                'end_time': block['end_time'],
                'block_type': block.get('block_type', 'fixed')
            })
        
        # Add scheduled tasks
        for task in scheduled_tasks:
            timeline.append({
                'type': 'task',
                'title': task.get('task_title', 'Task'),
                'task_id': task.get('task_id'),
                'start_time': task['start_time'],
                'end_time': task['end_time'],
                'priority': task.get('task_priority', 3),
                'status': task.get('status', 'scheduled')
            })
        
        # Add free slots
        for slot in free_slots:
            timeline.append({
                'type': 'free',
                'title': 'Free Time',
                'start_time': slot.start.strftime('%H:%M'),
                'end_time': slot.end.strftime('%H:%M'),
                'duration_minutes': slot.duration_minutes
            })
        
        # Sort timeline by start time
        timeline.sort(key=lambda x: x['start_time'])
        
        # Calculate statistics
        total_free_time = sum(slot.duration_minutes for slot in free_slots)
        total_scheduled_time = sum(
            int((datetime.strptime(t['end_time'], '%H:%M') - 
                 datetime.strptime(t['start_time'], '%H:%M')).total_seconds() / 60)
            for t in scheduled_tasks
        )
        
        return {
            'date': target_date,
            'timeline': timeline,
            'statistics': {
                'total_free_minutes': total_free_time,
                'total_scheduled_minutes': total_scheduled_time,
                'num_scheduled_tasks': len(scheduled_tasks),
                'num_free_slots': len(free_slots)
            }
        }
