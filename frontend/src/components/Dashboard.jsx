import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import {
  Calendar,
  Clock,
  Target,
  Zap,
  Plus,
  X,
  Edit3,
  CheckCircle2,
  Circle,
  AlertCircle,
  CalendarDays,
  BarChart3,
} from "lucide-react";
import ScheduleManager from "./ScheduleManager";
import DarkModeToggle from "./DarkModeToggle";
import PomodoroTimer, { TaskDetailPanel } from "./PomodoroTimer";
import TaskAnalytics from "./TaskAnalytics";
import AdvancedSearch from "./AdvancedSearch";

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskDuration, setTaskDuration] = useState("");
  const [taskPriority, setTaskPriority] = useState(3);
  const [taskDeadline, setTaskDeadline] = useState("");
  const [selectedMood, setSelectedMood] = useState("😐 Neutral");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [activeTab, setActiveTab] = useState("tasks"); // "tasks", "schedule", or "analytics"
  const [pomodoroState, setPomodoroState] = useState({
    timeLeft: 0,
    isActive: false,
    focusDuration: 25,
  });

  const API_BASE = "http://localhost:8000";

  // Mood/energy options
  const moods = [
    { value: "💤 Low", color: "text-blue-500", bg: "bg-blue-50" },
    { value: "😐 Neutral", color: "text-yellow-500", bg: "bg-yellow-50" },
    { value: "⚡ High", color: "text-green-500", bg: "bg-green-50" },
  ];

  const priorities = [
    { value: 1, label: "Very Low", color: "bg-gray-200 text-gray-600" },
    { value: 2, label: "Low", color: "bg-blue-200 text-blue-700" },
    { value: 3, label: "Medium", color: "bg-yellow-200 text-yellow-700" },
    { value: 4, label: "High", color: "bg-orange-200 text-orange-700" },
    { value: 5, label: "Critical", color: "bg-red-200 text-red-700" },
  ];

  const statuses = [
    { value: "todo", label: "To Do", icon: Circle, color: "text-gray-500" },
    {
      value: "in_progress",
      label: "In Progress",
      icon: Clock,
      color: "text-blue-500",
    },
    {
      value: "done",
      label: "Done",
      icon: CheckCircle2,
      color: "text-green-500",
    },
    { value: "skipped", label: "Skipped", icon: X, color: "text-red-500" },
  ];

  // Auth check
  useEffect(() => {
    supabase.auth.getSession().then((res) => {
      if (res.data.session) {
        setUser(res.data.session.user);
      } else {
        navigate("/signin");
      }
      setLoading(false);
    });
  }, [navigate]);

  // Fetch tasks
  const fetchTasks = async () => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/tasks?user_id=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      } else {
        console.error("Failed to fetch tasks:", res.statusText);
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [user]);

  // Update filtered tasks when tasks change
  useEffect(() => {
    setFilteredTasks(tasks);
  }, [tasks]);

  // Add Task
  const addTask = async () => {
    if (!taskTitle.trim()) return;

    const taskData = {
      user_id: user.id,
      title: taskTitle.trim(),
      description: taskDesc.trim() || null,
      duration_est: taskDuration ? parseInt(taskDuration) : null,
      priority: taskPriority,
      deadline: taskDeadline || null,
      mood_before: selectedMood,
      status: "todo",
    };

    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskData),
      });

      if (res.ok) {
        setTaskTitle("");
        setTaskDesc("");
        setTaskDuration("");
        setTaskPriority(3);
        setTaskDeadline("");
        setSelectedMood("😐 Neutral");
        setShowAddForm(false);
        fetchTasks();
      } else {
        console.error("Failed to add task:", res.statusText);
      }
    } catch (error) {
      console.error("Error adding task:", error);
    }
  };

  // Delete Task
  const deleteTask = async (taskId) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: "DELETE",
      });
      if (res.ok) fetchTasks();
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  };

  // Update task status
  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchTasks();
      }
    } catch (error) {
      console.error("Error updating task status:", error);
    }
  };

  // Calculate productivity stats
  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const inProgressTasks = tasks.filter(
    (t) => t.status === "in_progress"
  ).length;
  const totalTasks = tasks.length;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const urgentTasks = tasks.filter(
    (t) => t.priority >= 4 && t.status !== "done"
  ).length;

  // Group tasks by status
  const tasksByStatus = statuses.map((status) => ({
    ...status,
    tasks: tasks.filter((t) => t.status === status.value),
  }));

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/signin");
  };

  if (loading)
    return (
      <p className="text-center mt-20 text-gray-500">
        Loading your dashboard...
      </p>
    );

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header - Fixed and Compact */}
      <div className="bg-white border-b-2 border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                TaskZen Dashboard
              </h1>
              <p className="text-sm text-gray-700 font-medium">
                Welcome back, {user.email?.split("@")[0] || "User"}!
              </p>
            </div>
            <div className="flex gap-3 items-center">
              <DarkModeToggle />
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Task
              </button>
              <button
                onClick={handleLogout}
                className="bg-white hover:bg-gray-100 text-gray-800 font-semibold py-2.5 px-4 rounded-lg border-2 border-gray-300 hover:border-gray-400 transition-all duration-200"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Tab Navigation - Integrated */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setActiveTab("tasks")}
              className={`pb-2 px-4 font-semibold transition-all flex items-center gap-2 rounded-t-lg ${
                activeTab === "tasks"
                  ? "text-purple-700 bg-gray-50 border-b-4 border-purple-600"
                  : "text-gray-700 hover:text-purple-600 hover:bg-gray-50"
              }`}
            >
              <Target className="w-4 h-4" />
              Tasks
            </button>
            <button
              onClick={() => setActiveTab("schedule")}
              className={`pb-2 px-4 font-semibold transition-all flex items-center gap-2 rounded-t-lg ${
                activeTab === "schedule"
                  ? "text-purple-700 bg-gray-50 border-b-4 border-purple-600"
                  : "text-gray-700 hover:text-purple-600 hover:bg-gray-50"
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              Daily Schedule
            </button>
            <button
              onClick={() => setActiveTab("analytics")}
              className={`pb-2 px-4 font-semibold transition-all flex items-center gap-2 rounded-t-lg ${
                activeTab === "analytics"
                  ? "text-purple-700 bg-gray-50 border-b-4 border-purple-600"
                  : "text-gray-700 hover:text-purple-600 hover:bg-gray-50"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Analytics
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Schedule Tab Content */}
        {activeTab === "schedule" && <ScheduleManager userId={user.id} />}

        {/* Analytics Tab Content */}
        {activeTab === "analytics" && <TaskAnalytics userId={user.id} />}

        {/* Tasks Tab Content */}
        {activeTab === "tasks" && (
          <>
            {/* Advanced Search & Filter */}
            <div className="mb-4">
              <AdvancedSearch
                tasks={tasks}
                onFilteredResults={setFilteredTasks}
              />
            </div>

            {/* Stats Cards - Enhanced with Dynamic Visuals */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {/* Total Tasks Card */}
              <div className="bg-gradient-to-br from-purple-50 to-white rounded-lg shadow-md p-4 border-l-4 border-purple-600 hover:shadow-xl hover:scale-105 transition-all duration-300">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <p className="text-gray-700 text-sm font-semibold">
                      Total Tasks
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {totalTasks}
                    </p>
                  </div>
                  <div className="bg-purple-100 p-3 rounded-full">
                    <Target className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-purple-500 to-purple-600 h-1.5 rounded-full transition-all duration-1000 ease-out"
                    style={{
                      width: `${Math.min(
                        (totalTasks / (totalTasks || 1)) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Completed Tasks Card */}
              <div className="bg-gradient-to-br from-green-50 to-white rounded-lg shadow-md p-4 border-l-4 border-green-600 hover:shadow-xl hover:scale-105 transition-all duration-300">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <p className="text-gray-700 text-sm font-semibold">
                      Completed
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {completedTasks}
                    </p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-full">
                    <CheckCircle2 className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-green-500 to-green-600 h-1.5 rounded-full transition-all duration-1000 ease-out"
                    style={{
                      width: `${
                        totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              {/* Completion Rate Card with Circular Progress */}
              <div className="bg-gradient-to-br from-blue-50 to-white rounded-lg shadow-md p-4 border-l-4 border-blue-600 hover:shadow-xl hover:scale-105 transition-all duration-300">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-gray-700 text-sm font-semibold mb-1">
                      Completion Rate
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {completionRate}%
                    </p>
                  </div>
                  <div className="relative w-14 h-14">
                    <svg className="w-14 h-14 transform -rotate-90">
                      <circle
                        cx="28"
                        cy="28"
                        r="24"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                        className="text-gray-200"
                      />
                      <circle
                        cx="28"
                        cy="28"
                        r="24"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                        strokeDasharray={`${2 * Math.PI * 24}`}
                        strokeDashoffset={`${
                          2 * Math.PI * 24 * (1 - completionRate / 100)
                        }`}
                        className="text-blue-600 transition-all duration-1000 ease-out"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-blue-600" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Urgent Tasks Card */}
              <div className="bg-gradient-to-br from-red-50 to-white rounded-lg shadow-md p-4 border-l-4 border-red-600 hover:shadow-xl hover:scale-105 transition-all duration-300">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <p className="text-gray-700 text-sm font-semibold">
                      Urgent Tasks
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {urgentTasks}
                    </p>
                  </div>
                  <div
                    className={`p-3 rounded-full ${
                      urgentTasks > 0 ? "bg-red-100 animate-pulse" : "bg-red-50"
                    }`}
                  >
                    <AlertCircle className="w-6 h-6 text-red-600" />
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-red-500 to-red-600 h-1.5 rounded-full transition-all duration-1000 ease-out"
                    style={{
                      width: `${
                        totalTasks > 0 ? (urgentTasks / totalTasks) * 100 : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Two Column Layout: Task Board on Left */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Task Board - Takes 3 columns (full width) */}
              <div className="lg:col-span-3 space-y-4">
                {/* Pomodoro Timer and Task Detail Panel - Horizontal Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                  {/* Pomodoro Timer */}
                  <div className="bg-white rounded-lg shadow-lg p-5">
                    <PomodoroTimer
                      taskId={selectedTask?.id}
                      taskTitle={selectedTask?.title}
                      taskDescription={selectedTask?.description}
                      taskPriority={selectedTask?.priority}
                      taskTags={selectedTask?.tags}
                      taskDuration={
                        selectedTask?.duration_est || selectedTask?.duration
                      }
                      onComplete={() => {
                        console.log("Pomodoro completed!");
                        fetchTasks();
                      }}
                      onStateChange={(state) => setPomodoroState(state)}
                    />
                  </div>

                  {/* Task Detail Panel with Live Countdown */}
                  <TaskDetailPanel
                    task={selectedTask}
                    timeLeft={pomodoroState.timeLeft}
                    isActive={pomodoroState.isActive}
                    focusDuration={pomodoroState.focusDuration}
                    formatTime={(seconds) => {
                      const mins = Math.floor(seconds / 60);
                      const secs = seconds % 60;
                      return `${mins.toString().padStart(2, "0")}:${secs
                        .toString()
                        .padStart(2, "0")}`;
                    }}
                  />
                </div>

                {/* Selected Task Info Card */}
                {selectedTask && (
                  <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg shadow-lg p-5 border-2 border-indigo-200">
                    <h3 className="text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <Target className="w-5 h-5 text-indigo-600" />
                      Selected Task Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600 font-medium">
                          Title
                        </p>
                        <p className="font-semibold text-gray-900">
                          {selectedTask.title}
                        </p>
                      </div>
                      {selectedTask.description && (
                        <div>
                          <p className="text-sm text-gray-600 font-medium">
                            Description
                          </p>
                          <p className="text-gray-900">
                            {selectedTask.description}
                          </p>
                        </div>
                      )}
                      {selectedTask.deadline && (
                        <div>
                          <p className="text-sm text-gray-600 font-medium">
                            Deadline
                          </p>
                          <p className="text-gray-900">
                            {new Date(selectedTask.deadline).toLocaleString()}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-600 font-medium">
                          Priority
                        </p>
                        <span
                          className={`inline-block text-xs px-3 py-1 rounded-full font-bold ${
                            priorities.find(
                              (p) => p.value === selectedTask.priority
                            )?.color || priorities[2].color
                          }`}
                        >
                          {priorities.find(
                            (p) => p.value === selectedTask.priority
                          )?.label || "Medium"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Add Task Form */}
                {showAddForm && (
                  <div className="bg-white rounded-lg shadow-md p-5 border-2 border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Add New Task
                    </h3>
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Task Title *"
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 bg-white placeholder-gray-500"
                          required
                        />
                        <input
                          type="number"
                          placeholder="Duration (minutes)"
                          value={taskDuration}
                          onChange={(e) => setTaskDuration(e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 bg-white placeholder-gray-500"
                        />
                      </div>

                      <textarea
                        placeholder="Task Description"
                        value={taskDesc}
                        onChange={(e) => setTaskDesc(e.target.value)}
                        rows="3"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 bg-white placeholder-gray-500"
                      />

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Priority Level
                          </label>
                          <select
                            value={taskPriority}
                            onChange={(e) =>
                              setTaskPriority(parseInt(e.target.value))
                            }
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
                          >
                            {priorities.map((p) => (
                              <option key={p.value} value={p.value}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Current Mood
                          </label>
                          <select
                            value={selectedMood}
                            onChange={(e) => setSelectedMood(e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900 bg-white"
                          >
                            {moods.map((mood) => (
                              <option key={mood.value} value={mood.value}>
                                {mood.value}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Deadline
                          </label>
                          <input
                            type="datetime-local"
                            value={taskDeadline}
                            onChange={(e) => setTaskDeadline(e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
                          />
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={addTask}
                          className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                        >
                          Add Task
                        </button>
                        <button
                          onClick={() => setShowAddForm(false)}
                          className="bg-white hover:bg-gray-100 text-gray-800 font-semibold py-2.5 px-5 rounded-lg border-2 border-gray-300 hover:border-gray-400 transition-all duration-200"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Task Board - Kanban Style */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {tasksByStatus.map((statusGroup) => {
                const StatusIcon = statusGroup.icon;
                // Filter tasks by status from filteredTasks instead of tasks
                const statusTasks = filteredTasks.filter(
                  (t) => t.status === statusGroup.value
                );
                return (
                  <div
                    key={statusGroup.value}
                    className="bg-white rounded-lg shadow-lg p-4"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <StatusIcon className={`w-5 h-5 ${statusGroup.color}`} />
                      <h3 className="font-semibold text-gray-800 text-sm">
                        {statusGroup.label}
                      </h3>
                      <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                        {statusTasks.length}
                      </span>
                    </div>

                    <div className="space-y-3 max-h-[calc(100vh-350px)] overflow-y-auto">
                      {statusTasks.map((task) => {
                        const priority =
                          priorities.find((p) => p.value === task.priority) ||
                          priorities[2];
                        const mood =
                          moods.find((m) => m.value === task.mood_before) ||
                          moods[1];

                        return (
                          <div
                            key={task.id}
                            onClick={() => setSelectedTask(task)}
                            className="bg-white rounded-lg p-3 border-2 border-gray-200 hover:shadow-lg hover:border-purple-400 transition-all duration-200 cursor-pointer"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-semibold text-gray-900 text-sm line-clamp-2">
                                {task.title}
                              </h4>
                              <button
                                onClick={() => deleteTask(task.id)}
                                className="text-red-500 hover:text-red-700 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            {task.description && (
                              <p className="text-gray-700 text-xs mb-2 line-clamp-2">
                                {task.description}
                              </p>
                            )}

                            <div className="flex flex-wrap gap-2 mb-3">
                              <span
                                className={`text-xs px-2 py-1 rounded-full ${priority.color}`}
                              >
                                {priority.label}
                              </span>

                              {task.mood_before && (
                                <span
                                  className={`text-xs px-2 py-1 rounded-full ${mood.bg} ${mood.color}`}
                                >
                                  {task.mood_before}
                                </span>
                              )}

                              {task.duration_est && (
                                <span className="text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-700">
                                  {task.duration_est}min
                                </span>
                              )}
                            </div>

                            {task.deadline && (
                              <div className="flex items-center gap-1 text-xs text-gray-500 mb-3">
                                <Calendar className="w-3 h-3" />
                                {new Date(task.deadline).toLocaleDateString()}
                              </div>
                            )}

                            {/* Status Action Buttons */}
                            <div className="flex gap-1.5">
                              {task.status === "todo" && (
                                <button
                                  onClick={() =>
                                    updateTaskStatus(task.id, "in_progress")
                                  }
                                  className="text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold px-2.5 py-1.5 rounded-md transition-colors shadow-sm"
                                >
                                  Start
                                </button>
                              )}
                              {task.status === "in_progress" && (
                                <button
                                  onClick={() =>
                                    updateTaskStatus(task.id, "done")
                                  }
                                  className="text-xs bg-green-600 hover:bg-green-700 text-white font-semibold px-2.5 py-1.5 rounded-md transition-colors shadow-sm"
                                >
                                  Complete
                                </button>
                              )}
                              {task.status !== "done" &&
                                task.status !== "skipped" && (
                                  <button
                                    onClick={() =>
                                      updateTaskStatus(task.id, "skipped")
                                    }
                                    className="text-xs bg-gray-500 hover:bg-gray-600 text-white font-semibold px-2.5 py-1.5 rounded-md transition-colors shadow-sm"
                                  >
                                    Skip
                                  </button>
                                )}
                              {(task.status === "done" ||
                                task.status === "skipped") && (
                                <button
                                  onClick={() =>
                                    updateTaskStatus(task.id, "todo")
                                  }
                                  className="text-xs bg-amber-600 hover:bg-amber-700 text-white font-semibold px-2.5 py-1.5 rounded-md transition-colors shadow-sm"
                                >
                                  Restart
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {statusGroup.tasks.length === 0 && (
                        <div className="text-center py-8 text-gray-400">
                          <Circle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">
                            No {statusGroup.label.toLowerCase()} tasks
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Today's Focus Section - Enhanced with Quick Actions */}
            <div className="mt-4 bg-gradient-to-br from-yellow-50 via-white to-purple-50 rounded-xl shadow-lg p-6 border border-yellow-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-2 rounded-lg">
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  Today's Focus
                </h3>
                <span className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-semibold">
                  Top{" "}
                  {Math.min(
                    3,
                    tasks.filter(
                      (t) => t.status !== "done" && t.status !== "skipped"
                    ).length
                  )}{" "}
                  Priority
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tasks
                  .filter((t) => t.status !== "done" && t.status !== "skipped")
                  .sort((a, b) => (b.priority || 0) - (a.priority || 0))
                  .slice(0, 3)
                  .map((task) => {
                    const priority =
                      priorities.find((p) => p.value === task.priority) ||
                      priorities[2];
                    const progress = task.status === "in_progress" ? 50 : 0;
                    return (
                      <div
                        key={task.id}
                        className="bg-white rounded-xl p-4 border-2 border-purple-200 hover:shadow-xl hover:border-purple-400 transition-all duration-300 hover:scale-105 group"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <h4 className="font-bold text-gray-900 text-sm flex-1 pr-2 leading-tight">
                            {task.title}
                          </h4>
                          <span
                            className={`text-xs px-2 py-1 rounded-full font-bold ${priority.color} whitespace-nowrap`}
                          >
                            {priority.label}
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="mb-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-600 font-medium">
                              Progress
                            </span>
                            <span className="text-xs text-gray-900 font-bold">
                              {progress}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-2 rounded-full transition-all duration-500 ${
                                task.status === "in_progress"
                                  ? "bg-gradient-to-r from-blue-500 to-blue-600"
                                  : "bg-gray-300"
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between mb-3">
                          {task.duration_est && (
                            <span className="text-xs text-gray-700 flex items-center gap-1 font-medium bg-gray-100 px-2 py-1 rounded-md">
                              <Clock className="w-3 h-3" />
                              {task.duration_est}min
                            </span>
                          )}
                          <span
                            className={`text-xs px-2 py-1 rounded-md font-semibold ${
                              task.status === "in_progress"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {task.status === "in_progress"
                              ? "In Progress"
                              : "To Do"}
                          </span>
                        </div>

                        {/* Quick Action Buttons */}
                        <div className="flex gap-2 pt-2 border-t border-gray-100">
                          {task.status === "todo" && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                updateTaskStatus(task.id, "in_progress");
                              }}
                              className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-2 px-3 rounded-lg transition-all duration-200 text-xs flex items-center justify-center gap-1 shadow-md hover:shadow-lg"
                            >
                              <Circle className="w-3 h-3" />
                              Start
                            </button>
                          )}
                          {task.status === "in_progress" && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                updateTaskStatus(task.id, "done");
                              }}
                              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold py-2 px-3 rounded-lg transition-all duration-200 text-xs flex items-center justify-center gap-1 shadow-md hover:shadow-lg"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Complete
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTask(task);
                            }}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-3 rounded-lg transition-all duration-200 text-xs"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
              {tasks.filter(
                (t) => t.status !== "done" && t.status !== "skipped"
              ).length === 0 && (
                <div className="text-center py-10">
                  <div className="bg-gradient-to-r from-green-400 to-green-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="w-8 h-8 text-white" />
                  </div>
                  <p className="text-gray-900 text-lg font-bold mb-1">
                    All Clear!
                  </p>
                  <p className="text-gray-600 text-sm">
                    No pending tasks. Great job! 🎉
                  </p>
                </div>
              )}
            </div>

            {/* Productivity Insights - Enhanced */}
            <div className="mt-4 bg-gradient-to-br from-indigo-50 via-white to-purple-50 rounded-xl shadow-lg p-6 border border-indigo-200">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-2 rounded-lg">
                    <BarChart3 className="w-5 h-5 text-white" />
                  </div>
                  Productivity Insights
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Completion Rate with Enhanced Circular Progress */}
                <div className="bg-white rounded-xl p-5 shadow-md hover:shadow-xl transition-all duration-300">
                  <div className="text-center">
                    <div className="w-28 h-28 mx-auto mb-3 relative">
                      <svg className="w-28 h-28 transform -rotate-90">
                        <circle
                          cx="56"
                          cy="56"
                          r="48"
                          stroke="currentColor"
                          strokeWidth="10"
                          fill="none"
                          className="text-gray-200"
                        />
                        <circle
                          cx="56"
                          cy="56"
                          r="48"
                          stroke="url(#gradient1)"
                          strokeWidth="10"
                          fill="none"
                          strokeDasharray={`${2 * Math.PI * 48}`}
                          strokeDashoffset={`${
                            2 * Math.PI * 48 * (1 - completionRate / 100)
                          }`}
                          className="transition-all duration-1000 ease-out"
                          strokeLinecap="round"
                        />
                        <defs>
                          <linearGradient
                            id="gradient1"
                            x1="0%"
                            y1="0%"
                            x2="100%"
                            y2="100%"
                          >
                            <stop offset="0%" stopColor="#10b981" />
                            <stop offset="100%" stopColor="#059669" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold text-gray-900">
                          {completionRate}%
                        </span>
                        <span className="text-xs text-gray-600 font-medium">
                          Complete
                        </span>
                      </div>
                    </div>
                    <h4 className="font-bold text-gray-800 text-sm mb-1">
                      Overall Progress
                    </h4>
                    <p className="text-xs text-gray-600">
                      {completedTasks} of {totalTasks} tasks completed
                    </p>
                  </div>
                </div>

                {/* Mood Distribution with Enhanced Bars */}
                <div className="bg-white rounded-xl p-5 shadow-md hover:shadow-xl transition-all duration-300">
                  <h4 className="font-bold text-gray-800 text-sm mb-4 flex items-center gap-2">
                    <span className="text-lg">😊</span>
                    Mood Distribution
                  </h4>
                  <div className="space-y-3">
                    {moods.map((mood) => {
                      const count = tasks.filter(
                        (t) => t.mood_before === mood.value
                      ).length;
                      const percentage =
                        totalTasks > 0 ? (count / totalTasks) * 100 : 0;
                      return (
                        <div key={mood.value}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-700">
                              {mood.value}
                            </span>
                            <span className="text-xs text-gray-600 font-bold">
                              {count} tasks
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                              <div
                                className={`h-3 rounded-full transition-all duration-1000 ease-out ${mood.color.replace(
                                  "text-",
                                  "bg-"
                                )}`}
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-700 font-bold w-10 text-right">
                              {Math.round(percentage)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Actions with Enhanced Design */}
                <div className="bg-white rounded-xl p-5 shadow-md hover:shadow-xl transition-all duration-300">
                  <h4 className="font-bold text-gray-800 text-sm mb-4 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-purple-600" />
                    Quick Actions
                  </h4>
                  <div className="space-y-2.5">
                    <button
                      onClick={() => setActiveTab("schedule")}
                      className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white py-2.5 px-4 rounded-lg transition-all hover:shadow-lg text-sm font-bold flex items-center justify-center gap-2 group"
                    >
                      <CalendarDays className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      Schedule Today's Tasks
                    </button>
                    <button className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white py-2.5 px-4 rounded-lg transition-all hover:shadow-lg text-sm font-bold flex items-center justify-center gap-2 group">
                      <Zap className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      AI Recommendations
                    </button>
                    <button
                      onClick={() => setActiveTab("analytics")}
                      className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white py-2.5 px-4 rounded-lg transition-all hover:shadow-lg text-sm font-bold flex items-center justify-center gap-2 group"
                    >
                      <BarChart3 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      View Analytics
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
