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
import PomodoroTimer from "./PomodoroTimer";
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-6">
      {/* Header */}
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              TaskZen Dashboard
            </h1>
            <p className="text-gray-600">
              Welcome back, {user.email?.split("@")[0] || "User"}!
            </p>
          </div>
          <div className="flex gap-3 items-center">
            <DarkModeToggle />
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add Task
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-8 border-b border-gray-200 bg-white rounded-t-xl px-6 shadow-sm">
          <button
            onClick={() => setActiveTab("tasks")}
            className={`pb-3 px-4 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === "tasks"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-600 hover:text-blue-600"
            }`}
          >
            <Target className="w-5 h-5" />
            Tasks
          </button>
          <button
            onClick={() => setActiveTab("schedule")}
            className={`pb-3 px-4 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === "schedule"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-600 hover:text-blue-600"
            }`}
          >
            <CalendarDays className="w-5 h-5" />
            Daily Schedule
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`pb-3 px-4 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === "analytics"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-600 hover:text-blue-600"
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            Analytics
          </button>
        </div>

        {/* Schedule Tab Content */}
        {activeTab === "schedule" && <ScheduleManager userId={user.id} />}

        {/* Analytics Tab Content */}
        {activeTab === "analytics" && <TaskAnalytics userId={user.id} />}

        {/* Tasks Tab Content */}
        {activeTab === "tasks" && (
          <>
            {/* Advanced Search & Filter */}
            <div className="mb-6">
              <AdvancedSearch
                tasks={tasks}
                onFilteredResults={setFilteredTasks}
              />
            </div>

            {/* Two Column Layout: Task Board + Pomodoro Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Task Board - Takes 2 columns */}
              <div className="lg:col-span-2 space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500 hover:shadow-xl transition-shadow duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm font-medium">
                          Total Tasks
                        </p>
                        <p className="text-3xl font-bold text-gray-800">
                          {totalTasks}
                        </p>
                      </div>
                      <Target className="w-8 h-8 text-blue-500" />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500 hover:shadow-xl transition-shadow duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm font-medium">
                          Completed
                        </p>
                        <p className="text-3xl font-bold text-gray-800">
                          {completedTasks}
                        </p>
                      </div>
                      <CheckCircle2 className="w-8 h-8 text-green-500" />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500 hover:shadow-xl transition-shadow duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm font-medium">
                          Completion Rate
                        </p>
                        <p className="text-3xl font-bold text-gray-800">
                          {completionRate}%
                        </p>
                      </div>
                      <Zap className="w-8 h-8 text-purple-500" />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500 hover:shadow-xl transition-shadow duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm font-medium">
                          Urgent Tasks
                        </p>
                        <p className="text-3xl font-bold text-gray-800">
                          {urgentTasks}
                        </p>
                      </div>
                      <AlertCircle className="w-8 h-8 text-red-500" />
                    </div>
                  </div>
                </div>

                {/* Add Task Form */}
                {showAddForm && (
                  <div className="bg-white rounded-xl shadow-lg p-6 mb-8 border border-gray-200">
                    <h3 className="text-xl font-semibold text-gray-800 mb-4">
                      Add New Task
                    </h3>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder="Task Title *"
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                        <input
                          type="number"
                          placeholder="Duration (minutes)"
                          value={taskDuration}
                          onChange={(e) => setTaskDuration(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <textarea
                        placeholder="Task Description"
                        value={taskDesc}
                        onChange={(e) => setTaskDesc(e.target.value)}
                        rows="3"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Priority Level
                          </label>
                          <select
                            value={taskPriority}
                            onChange={(e) =>
                              setTaskPriority(parseInt(e.target.value))
                            }
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {priorities.map((p) => (
                              <option key={p.value} value={p.value}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Current Mood
                          </label>
                          <select
                            value={selectedMood}
                            onChange={(e) => setSelectedMood(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                          >
                            {moods.map((mood) => (
                              <option key={mood.value} value={mood.value}>
                                {mood.value}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Deadline
                          </label>
                          <input
                            type="datetime-local"
                            value={taskDeadline}
                            onChange={(e) => setTaskDeadline(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={addTask}
                          className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
                        >
                          Add Task
                        </button>
                        <button
                          onClick={() => setShowAddForm(false)}
                          className="bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-colors duration-200"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Pomodoro Sidebar - Takes 1 column */}
              <div className="lg:col-span-1 space-y-6">
                <PomodoroTimer
                  taskId={selectedTask?.id}
                  taskTitle={selectedTask?.title}
                  onComplete={() => {
                    console.log("Pomodoro completed!");
                    fetchTasks();
                  }}
                />

                {/* Quick Task Info Card */}
                {selectedTask && (
                  <div className="bg-white rounded-xl shadow-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">
                      Selected Task
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-gray-600">Title</p>
                        <p className="font-semibold text-gray-800">
                          {selectedTask.title}
                        </p>
                      </div>
                      {selectedTask.description && (
                        <div>
                          <p className="text-sm text-gray-600">Description</p>
                          <p className="text-gray-800">
                            {selectedTask.description}
                          </p>
                        </div>
                      )}
                      {selectedTask.deadline && (
                        <div>
                          <p className="text-sm text-gray-600">Deadline</p>
                          <p className="text-gray-800">
                            {new Date(selectedTask.deadline).toLocaleString()}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-600">Priority</p>
                        <span
                          className={`inline-block text-xs px-2 py-1 rounded-full ${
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

                {/* Quick Stats */}
                <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl shadow-md p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Quick Stats
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Total Tasks:</span>
                      <span className="font-bold text-gray-800">
                        {totalTasks}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Completed:</span>
                      <span className="font-bold text-green-600">
                        {completedTasks}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">In Progress:</span>
                      <span className="font-bold text-blue-600">
                        {inProgressTasks}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Completion Rate:</span>
                      <span className="font-bold text-purple-600">
                        {completionRate}%
                      </span>
                    </div>
                  </div>
                </div>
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
                    className="bg-white rounded-xl shadow-lg p-6"
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <StatusIcon className={`w-5 h-5 ${statusGroup.color}`} />
                      <h3 className="font-semibold text-gray-800">
                        {statusGroup.label}
                      </h3>
                      <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                        {statusTasks.length}
                      </span>
                    </div>

                    <div className="space-y-3 max-h-96 overflow-y-auto">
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
                            className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:shadow-lg transition-shadow duration-200 cursor-pointer hover:border-blue-300"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-medium text-gray-800 line-clamp-2">
                                {task.title}
                              </h4>
                              <button
                                onClick={() => deleteTask(task.id)}
                                className="text-red-400 hover:text-red-600 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            {task.description && (
                              <p className="text-gray-600 text-sm mb-3 line-clamp-2">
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
                            <div className="flex gap-1">
                              {task.status === "todo" && (
                                <button
                                  onClick={() =>
                                    updateTaskStatus(task.id, "in_progress")
                                  }
                                  className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-full transition-colors"
                                >
                                  Start
                                </button>
                              )}
                              {task.status === "in_progress" && (
                                <button
                                  onClick={() =>
                                    updateTaskStatus(task.id, "done")
                                  }
                                  className="text-xs bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-full transition-colors"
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
                                    className="text-xs bg-gray-400 hover:bg-gray-500 text-white px-3 py-1 rounded-full transition-colors"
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
                                  className="text-xs bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded-full transition-colors"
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

            {/* Today's Focus Section */}
            <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500" />
                Today's Focus
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tasks
                  .filter((t) => t.status !== "done" && t.status !== "skipped")
                  .sort((a, b) => (b.priority || 0) - (a.priority || 0))
                  .slice(0, 3)
                  .map((task) => {
                    const priority =
                      priorities.find((p) => p.value === task.priority) ||
                      priorities[2];
                    return (
                      <div
                        key={task.id}
                        className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200 hover:shadow-md transition-shadow duration-200"
                      >
                        <h4 className="font-medium text-gray-800 mb-2">
                          {task.title}
                        </h4>
                        <div className="flex justify-between items-center">
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${priority.color}`}
                          >
                            {priority.label}
                          </span>
                          {task.duration_est && (
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {task.duration_est}min
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
              {tasks.filter(
                (t) => t.status !== "done" && t.status !== "skipped"
              ).length === 0 && (
                <p className="text-gray-500 text-center py-8">
                  No pending tasks. Great job! 🎉
                </p>
              )}
            </div>

            {/* Productivity Insights */}
            <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                Productivity Insights
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto mb-3 relative">
                    <svg className="w-24 h-24 transform -rotate-90">
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="none"
                        className="text-gray-200"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="none"
                        strokeDasharray={`${2 * Math.PI * 40}`}
                        strokeDashoffset={`${
                          2 * Math.PI * 40 * (1 - completionRate / 100)
                        }`}
                        className="text-green-500 transition-all duration-1000"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl font-bold text-gray-800">
                        {completionRate}%
                      </span>
                    </div>
                  </div>
                  <p className="text-gray-600">Completion Rate</p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-gray-800">
                    Mood Distribution
                  </h4>
                  {moods.map((mood) => {
                    const count = tasks.filter(
                      (t) => t.mood_before === mood.value
                    ).length;
                    const percentage =
                      totalTasks > 0 ? (count / totalTasks) * 100 : 0;
                    return (
                      <div key={mood.value} className="flex items-center gap-3">
                        <span className="text-sm w-16">{mood.value}</span>
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${mood.color.replace(
                              "text-",
                              "bg-"
                            )}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500 w-8">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-gray-800">Quick Actions</h4>
                  <button className="w-full bg-blue-100 hover:bg-blue-200 text-blue-700 py-2 px-4 rounded-lg transition-colors hover:shadow-md text-sm">
                    Schedule Today's Tasks
                  </button>
                  <button className="w-full bg-purple-100 hover:bg-purple-200 text-purple-700 py-2 px-4 rounded-lg transition-colors hover:shadow-md text-sm">
                    AI Recommendations
                  </button>
                  <button className="w-full bg-green-100 hover:bg-green-200 text-green-700 py-2 px-4 rounded-lg transition-colors hover:shadow-md text-sm">
                    View Analytics
                  </button>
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
