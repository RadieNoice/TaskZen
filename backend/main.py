from fastapi import FastAPI, HTTPException, Query, Body, UploadFile, File
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client
import os
from dotenv import load_dotenv
from typing import Optional, List
import logging
from datetime import datetime, date

# Import models and scheduler
from models import (
    Task, TaskUpdate, ScheduleBlock, ScheduleBlockCreate,
    ScheduledTask, AutoScheduleRequest, AutoScheduleResponse,
    DailyScheduleView
)
from scheduler import TaskScheduler
from ics_parser import ICSParser, validate_ics_file, merge_schedule_blocks

# Set up logging to see what's happening
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

load_dotenv()

app = FastAPI()

# CORS setup - Allow Docker container communication
origins = [
    "http://localhost:5173",  # React dev server
    "http://localhost:3000",  # Alternative React port
    "http://localhost",       # Docker frontend
    "http://localhost:80",    # Docker frontend with port
    "http://frontend",        # Docker service name
    "http://frontend:80",     # Docker service with port
]

# Get additional origins from environment variable
additional_origins = os.environ.get("ALLOWED_ORIGINS", "")
if additional_origins:
    origins.extend(additional_origins.split(","))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],      # GET, POST, PUT, DELETE, PATCH
    allow_headers=["*"],
)

# Supabase setup
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError(
        "Supabase credentials not found. "
        "Make sure SUPABASE_URL and SUPABASE_KEY are set in your environment or .env file."
    )

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Initialize scheduler
scheduler = TaskScheduler()

# Health check endpoint for Docker
@app.get("/health")
async def health_check():
    """
    Health check endpoint for Docker container monitoring.
    """
    return {
        "status": "healthy",
        "service": "taskzen-backend",
        "timestamp": datetime.now().isoformat()
    }

# Root endpoint
@app.get("/")
async def root():
    """
    Root endpoint to verify API is running.
    """
    return {
        "message": "TaskZen API is running",
        "version": "1.0.0",
        "endpoints": {
            "health": "/health",
            "tasks": "/tasks",
            "schedule": "/schedule",
            "import": "/import-ics"
        }
    }

# Routes
@app.get("/tasks")
async def get_tasks(user_id: str = Query(..., description="User ID to fetch tasks for")):
    """
    Fetch all tasks for a given user.
    """
    try:
        logger.info(f"Fetching tasks for user_id: {user_id}")
        
        # Validate UUID format
        if not user_id or len(user_id) != 36:
            raise HTTPException(status_code=400, detail="Invalid user_id format")
        
        response = (
            supabase.table("tasks")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=False)
            .execute()
        )
        
        logger.info(f"Supabase response: {response}")
        
        # Check if the response has data
        if hasattr(response, 'data') and response.data is not None:
            return response.data
        else:
            logger.warning("No data returned from Supabase")
            return []
            
    except Exception as e:
        logger.error(f"Error fetching tasks: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching tasks: {str(e)}")

@app.post("/tasks")
async def add_task(task: Task):
    """
    Insert a new task for a given user.
    """
    try:
        logger.info(f"Adding task: {task.dict()}")
        
        # Convert to dict and remove None values
        task_data = {k: v for k, v in task.dict().items() if v is not None}
        
        response = supabase.table("tasks").insert(task_data).execute()
        
        logger.info(f"Insert response: {response}")
        
        if hasattr(response, 'data') and response.data:
            return response.data[0] if response.data else {}
        else:
            raise HTTPException(status_code=500, detail="Failed to insert task")
            
    except Exception as e:
        logger.error(f"Error inserting task: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error inserting task: {str(e)}")

@app.put("/tasks/{task_id}")
async def update_task(task_id: str, task_update: TaskUpdate):
    """
    Update a task's fields.
    """
    try:
        logger.info(f"Updating task {task_id} with: {task_update.dict()}")
        
        # Validate UUID format
        if not task_id or len(task_id) != 36:
            raise HTTPException(status_code=400, detail="Invalid task_id format")
        
        # Only include non-None values in update
        update_data = {k: v for k, v in task_update.dict().items() if v is not None}
        
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        response = supabase.table("tasks").update(update_data).eq("id", task_id).execute()
        
        logger.info(f"Update response: {response}")
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Task not found")
        
        return response.data[0] if response.data else {}
        
    except Exception as e:
        logger.error(f"Error updating task: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error updating task: {str(e)}")

@app.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    """
    Delete a task by UUID.
    """
    try:
        logger.info(f"Deleting task with id: {task_id}")
        
        # Validate UUID format
        if not task_id or len(task_id) != 36:
            raise HTTPException(status_code=400, detail="Invalid task_id format")
        
        response = supabase.table("tasks").delete().eq("id", task_id).execute()
        
        logger.info(f"Delete response: {response}")
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Task not found")
        return {"message": "Task deleted successfully"}
        
    except Exception as e:
        logger.error(f"Error deleting task: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error deleting task: {str(e)}")

# ==================== SCHEDULE BLOCK ENDPOINTS ====================

@app.get("/schedule-blocks")
async def get_schedule_blocks(user_id: str = Query(..., description="User ID")):
    """
    Get all schedule blocks for a user.
    """
    try:
        logger.info(f"Fetching schedule blocks for user_id: {user_id}")
        
        response = (
            supabase.table("schedule_blocks")
            .select("*")
            .eq("user_id", user_id)
            .order("start_time", desc=False)
            .execute()
        )
        
        return response.data if hasattr(response, 'data') and response.data else []
        
    except Exception as e:
        logger.error(f"Error fetching schedule blocks: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching schedule blocks: {str(e)}")

@app.post("/schedule-blocks")
async def create_schedule_block(block: ScheduleBlockCreate):
    """
    Create a new schedule block (class, meeting, break, etc.)
    """
    try:
        logger.info(f"Creating schedule block: {block.dict()}")
        
        block_data = block.dict()
        response = supabase.table("schedule_blocks").insert(block_data).execute()
        
        if hasattr(response, 'data') and response.data:
            return response.data[0]
        else:
            raise HTTPException(status_code=500, detail="Failed to create schedule block")
            
    except Exception as e:
        logger.error(f"Error creating schedule block: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error creating schedule block: {str(e)}")

@app.delete("/schedule-blocks/{block_id}")
async def delete_schedule_block(block_id: str):
    """
    Delete a schedule block.
    """
    try:
        logger.info(f"Deleting schedule block: {block_id}")
        
        response = supabase.table("schedule_blocks").delete().eq("id", block_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Schedule block not found")
        
        return {"message": "Schedule block deleted successfully"}
        
    except Exception as e:
        logger.error(f"Error deleting schedule block: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error deleting schedule block: {str(e)}")

# ==================== ICS CALENDAR IMPORT ENDPOINTS ====================

@app.post("/import-calendar")
async def import_calendar(
    file: UploadFile = File(...),
    user_id: str = Query(..., description="User ID"),
    merge_strategy: str = Query("skip_duplicates", description="Merge strategy: skip_duplicates, replace, or merge_all"),
    skip_all_day: bool = Query(True, description="Skip all-day events")
):
    """
    Import calendar events from .ics file and convert to schedule blocks.
    
    Supports:
    - Google Calendar exports (.ics)
    - Outlook Calendar exports (.ics)
    - Apple Calendar exports (.ics)
    - Any standard iCalendar format
    
    Merge strategies:
    - skip_duplicates: Don't import events that match existing blocks (default)
    - merge_all: Import all events, create duplicates if needed
    - replace: Replace matching existing blocks with imported ones
    
    Returns:
    - List of imported schedule blocks
    - Import summary with statistics
    """
    try:
        logger.info(f"Importing calendar for user {user_id}")
        
        # Validate file type
        if not file.filename.endswith('.ics'):
            raise HTTPException(status_code=400, detail="Only .ics files are supported")
        
        # Read file content
        file_content = await file.read()
        
        # Validate ICS file
        is_valid, error_message = validate_ics_file(file_content)
        if not is_valid:
            raise HTTPException(status_code=400, detail=error_message)
        
        # Parse ICS file
        parser = ICSParser()
        events = parser.parse_ics_file(file_content)
        
        if not events:
            raise HTTPException(
                status_code=400, 
                detail="No valid events found in calendar file"
            )
        
        # Convert events to schedule blocks
        schedule_blocks = parser.convert_to_schedule_blocks(
            events, 
            user_id,
            skip_all_day=skip_all_day
        )
        
        if not schedule_blocks:
            raise HTTPException(
                status_code=400,
                detail="No schedule blocks could be created from events"
            )
        
        # Get existing schedule blocks for duplicate detection
        existing_response = (
            supabase.table("schedule_blocks")
            .select("*")
            .eq("user_id", user_id)
            .execute()
        )
        existing_blocks = existing_response.data if hasattr(existing_response, 'data') else []
        
        # Merge with existing blocks based on strategy
        blocks_to_insert, duplicates_skipped = merge_schedule_blocks(
            existing_blocks,
            schedule_blocks,
            merge_strategy
        )
        
        # Insert new schedule blocks
        inserted_blocks = []
        if blocks_to_insert:
            insert_response = supabase.table("schedule_blocks").insert(blocks_to_insert).execute()
            inserted_blocks = insert_response.data if hasattr(insert_response, 'data') else []
        
        # Generate import summary
        summary = parser.get_import_summary(schedule_blocks)
        summary['duplicates_skipped'] = duplicates_skipped
        summary['blocks_inserted'] = len(inserted_blocks)
        summary['merge_strategy'] = merge_strategy
        
        return {
            "success": True,
            "message": f"Successfully imported {len(inserted_blocks)} schedule blocks from calendar",
            "imported_blocks": inserted_blocks,
            "summary": summary,
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error importing calendar: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error importing calendar: {str(e)}")

@app.post("/preview-calendar-import")
async def preview_calendar_import(
    file: UploadFile = File(...),
    user_id: str = Query(..., description="User ID"),
    skip_all_day: bool = Query(True, description="Skip all-day events")
):
    """
    Preview calendar import without actually importing.
    
    Returns:
    - List of events that would be imported
    - Statistics and summary
    - Duplicate detection results
    
    Use this to show users what will be imported before committing.
    """
    try:
        logger.info(f"Previewing calendar import for user {user_id}")
        
        # Validate file type
        if not file.filename.endswith('.ics'):
            raise HTTPException(status_code=400, detail="Only .ics files are supported")
        
        # Read file content
        file_content = await file.read()
        
        # Validate ICS file
        is_valid, error_message = validate_ics_file(file_content)
        if not is_valid:
            raise HTTPException(status_code=400, detail=error_message)
        
        # Parse ICS file
        parser = ICSParser()
        events = parser.parse_ics_file(file_content)
        
        if not events:
            return {
                "success": False,
                "message": "No valid events found in calendar file",
                "events": [],
                "preview_blocks": [],
                "summary": {"total_blocks": 0}
            }
        
        # Convert events to schedule blocks
        schedule_blocks = parser.convert_to_schedule_blocks(
            events,
            user_id,
            skip_all_day=skip_all_day
        )
        
        # Get existing blocks for duplicate detection
        existing_response = (
            supabase.table("schedule_blocks")
            .select("*")
            .eq("user_id", user_id)
            .execute()
        )
        existing_blocks = existing_response.data if hasattr(existing_response, 'data') else []
        
        # Check for duplicates
        _, duplicates_count = merge_schedule_blocks(
            existing_blocks,
            schedule_blocks,
            'skip_duplicates'
        )
        
        # Generate summary
        summary = parser.get_import_summary(schedule_blocks)
        summary['potential_duplicates'] = duplicates_count
        summary['new_blocks'] = len(schedule_blocks) - duplicates_count
        
        return {
            "success": True,
            "message": f"Preview: {len(schedule_blocks)} blocks would be created from {len(events)} events",
            "events": events,
            "preview_blocks": schedule_blocks,
            "summary": summary,
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error previewing calendar import: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error previewing calendar: {str(e)}")

# ==================== SCHEDULED TASKS ENDPOINTS ====================

@app.get("/scheduled-tasks")
async def get_scheduled_tasks(
    user_id: str = Query(..., description="User ID"),
    date: Optional[str] = Query(None, description="Date filter (YYYY-MM-DD)")
):
    """
    Get scheduled tasks for a user, optionally filtered by date.
    """
    try:
        logger.info(f"Fetching scheduled tasks for user_id: {user_id}, date: {date}")
        
        query = supabase.table("scheduled_tasks").select("*").eq("user_id", user_id)
        
        if date:
            query = query.eq("scheduled_date", date)
        
        response = query.order("start_time", desc=False).execute()
        
        return response.data if hasattr(response, 'data') and response.data else []
        
    except Exception as e:
        logger.error(f"Error fetching scheduled tasks: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching scheduled tasks: {str(e)}")

@app.delete("/scheduled-tasks/{scheduled_task_id}")
async def delete_scheduled_task(scheduled_task_id: str):
    """
    Remove a task from the schedule.
    """
    try:
        logger.info(f"Deleting scheduled task: {scheduled_task_id}")
        
        response = supabase.table("scheduled_tasks").delete().eq("id", scheduled_task_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Scheduled task not found")
        
        return {"message": "Scheduled task deleted successfully"}
        
    except Exception as e:
        logger.error(f"Error deleting scheduled task: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error deleting scheduled task: {str(e)}")

# ==================== AUTO-SCHEDULING ENDPOINTS ====================

@app.post("/auto-schedule", response_model=AutoScheduleResponse)
async def auto_schedule_tasks(request: AutoScheduleRequest):
    """
    Automatically schedule tasks into free time slots for a given date.
    
    This endpoint:
    1. Retrieves the user's schedule blocks for the target date
    2. Identifies free time slots
    3. Prioritizes tasks by urgency, priority, and deadline
    4. Allocates tasks to optimal time slots
    5. Saves the schedule to the database
    """
    try:
        logger.info(f"Auto-scheduling for user {request.user_id} on {request.target_date}")
        
        # Get user's schedule blocks
        schedule_response = (
            supabase.table("schedule_blocks")
            .select("*")
            .eq("user_id", request.user_id)
            .execute()
        )
        schedule_blocks = schedule_response.data if hasattr(schedule_response, 'data') else []
        
        # Filter schedule blocks for target day of week
        target_date_obj = datetime.strptime(request.target_date, "%Y-%m-%d")
        day_of_week = target_date_obj.strftime("%A").lower()
        
        filtered_blocks = [
            block for block in schedule_blocks
            if block.get('day_of_week') in [day_of_week, 'daily', None]
            or block.get('recurring') is False
        ]
        
        # Get already scheduled tasks for this date
        existing_scheduled = (
            supabase.table("scheduled_tasks")
            .select("*")
            .eq("user_id", request.user_id)
            .eq("scheduled_date", request.target_date)
            .execute()
        )
        already_scheduled = existing_scheduled.data if hasattr(existing_scheduled, 'data') else []
        
        # CLEAR EXISTING SCHEDULED TASKS for this date before re-scheduling
        # This prevents accumulation of duplicate schedules
        if already_scheduled:
            logger.info(f"Clearing {len(already_scheduled)} existing scheduled tasks for {request.target_date}")
            for scheduled_task in already_scheduled:
                try:
                    supabase.table("scheduled_tasks").delete().eq("id", scheduled_task["id"]).execute()
                except Exception as delete_error:
                    logger.warning(f"Failed to delete scheduled task {scheduled_task['id']}: {delete_error}")
            # Reset the list since we've cleared everything
            already_scheduled = []
        
        # Get tasks to schedule
        if request.task_ids:
            # Schedule specific tasks
            tasks_to_schedule = []
            for task_id in request.task_ids:
                task_response = supabase.table("tasks").select("*").eq("id", task_id).execute()
                if task_response.data:
                    tasks_to_schedule.extend(task_response.data)
        else:
            # Schedule all pending tasks for this user
            tasks_response = (
                supabase.table("tasks")
                .select("*")
                .eq("user_id", request.user_id)
                .in_("status", ["todo", "in_progress"])
                .execute()
            )
            tasks_to_schedule = tasks_response.data if hasattr(tasks_response, 'data') else []
        
        # Find free slots
        free_slots = scheduler.get_free_slots(
            filtered_blocks,
            already_scheduled,
            request.target_date
        )
        
        logger.info(f"Found {len(free_slots)} free slots")
        
        # Schedule tasks
        scheduled, unscheduled = scheduler.schedule_tasks(
            tasks_to_schedule,
            free_slots,
            request.target_date
        )
        
        # Save scheduled tasks to database
        if scheduled:
            insert_response = supabase.table("scheduled_tasks").insert(scheduled).execute()
            if not insert_response.data:
                logger.warning("Failed to insert scheduled tasks")
        
        return AutoScheduleResponse(
            success=len(scheduled) > 0,
            message=f"Successfully scheduled {len(scheduled)} tasks. {len(unscheduled)} tasks could not be scheduled.",
            scheduled_tasks=scheduled,
            unscheduled_tasks=unscheduled,
            total_scheduled=len(scheduled),
            total_unscheduled=len(unscheduled)
        )
        
    except Exception as e:
        logger.error(f"Error in auto-schedule: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error in auto-schedule: {str(e)}")

@app.get("/daily-schedule/{user_id}/{date}")
async def get_daily_schedule(user_id: str, date: str):
    """
    Get a complete view of the daily schedule including:
    - Fixed schedule blocks
    - Scheduled tasks
    - Free time slots
    - Statistics
    """
    try:
        logger.info(f"Getting daily schedule for user {user_id} on {date}")
        
        # Get schedule blocks
        schedule_response = (
            supabase.table("schedule_blocks")
            .select("*")
            .eq("user_id", user_id)
            .execute()
        )
        schedule_blocks = schedule_response.data if hasattr(schedule_response, 'data') else []
        
        # Filter for day of week
        target_date_obj = datetime.strptime(date, "%Y-%m-%d")
        day_of_week = target_date_obj.strftime("%A").lower()
        
        filtered_blocks = [
            block for block in schedule_blocks
            if block.get('day_of_week') in [day_of_week, 'daily', None]
        ]
        
        # Get scheduled tasks
        scheduled_response = (
            supabase.table("scheduled_tasks")
            .select("*")
            .eq("user_id", user_id)
            .eq("scheduled_date", date)
            .execute()
        )
        scheduled_tasks = scheduled_response.data if hasattr(scheduled_response, 'data') else []
        
        # Generate complete schedule view
        schedule_view = scheduler.get_daily_schedule_view(
            filtered_blocks,
            scheduled_tasks,
            date
        )
        
        return schedule_view
        
    except Exception as e:
        logger.error(f"Error getting daily schedule: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error getting daily schedule: {str(e)}")

# ==================== HEALTH CHECK ====================

@app.get("/health")
async def health_check():
    """
    Simple health check endpoint.
    """
    try:
        # Test Supabase connection
        response = supabase.table("tasks").select("count", count="exact").limit(1).execute()
        return {"status": "healthy", "supabase": "connected"}
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return {"status": "unhealthy", "error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)