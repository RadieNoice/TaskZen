from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client
import os
from dotenv import load_dotenv
from typing import Optional
import logging

# Set up logging to see what's happening
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

load_dotenv()

app = FastAPI()

# CORS setup
origins = [
    "http://localhost:5173",  # your React dev server
    "http://localhost:3000",  # if you use other ports
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],      # GET, POST, PUT, DELETE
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

# Pydantic models
class Task(BaseModel):
    user_id: str
    title: str
    description: Optional[str] = None
    duration_est: Optional[int] = None
    deadline: Optional[str] = None   # could use datetime if you want
    priority: Optional[int] = None
    status: Optional[str] = "todo"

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

# Health check endpoint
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