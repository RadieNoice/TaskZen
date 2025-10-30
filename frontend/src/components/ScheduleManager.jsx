import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import {
  Calendar,
  Clock,
  Plus,
  X,
  Save,
  Zap,
  AlertCircle,
  CheckCircle2,
  Loader,
  Upload,
} from "lucide-react";
import CalendarImport from "./CalendarImport";

const ScheduleManager = ({ userId }) => {
  const [scheduleBlocks, setScheduleBlocks] = useState([]);
  const [scheduledTasks, setScheduledTasks] = useState([]);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [showAddBlock, setShowAddBlock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [autoScheduleLoading, setAutoScheduleLoading] = useState(false);
  const [dailyView, setDailyView] = useState(null);
  const [showImport, setShowImport] = useState(false);

  const API_BASE = "http://localhost:8000";

  // Form state for new schedule block
  const [newBlock, setNewBlock] = useState({
    title: "",
    start_time: "",
    end_time: "",
    block_type: "class",
    day_of_week: "daily",
    description: "",
    recurring: true,
  });

  const blockTypes = [
    { value: "class", label: "Class", color: "bg-blue-500" },
    { value: "meeting", label: "Meeting", color: "bg-purple-500" },
    { value: "break", label: "Break", color: "bg-green-500" },
    { value: "personal", label: "Personal", color: "bg-yellow-500" },
    { value: "fixed", label: "Fixed Event", color: "bg-red-500" },
  ];

  const daysOfWeek = [
    { value: "daily", label: "Every Day" },
    { value: "monday", label: "Monday" },
    { value: "tuesday", label: "Tuesday" },
    { value: "wednesday", label: "Wednesday" },
    { value: "thursday", label: "Thursday" },
    { value: "friday", label: "Friday" },
    { value: "saturday", label: "Saturday" },
    { value: "sunday", label: "Sunday" },
  ];

  // Fetch schedule blocks
  const fetchScheduleBlocks = async () => {
    try {
      const res = await fetch(`${API_BASE}/schedule-blocks?user_id=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setScheduleBlocks(data);
      }
    } catch (error) {
      console.error("Error fetching schedule blocks:", error);
    }
  };

  // Fetch daily schedule view
  const fetchDailyView = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/daily-schedule/${userId}/${selectedDate}`
      );
      if (res.ok) {
        const data = await res.json();
        setDailyView(data);
      }
    } catch (error) {
      console.error("Error fetching daily schedule:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchScheduleBlocks();
      fetchDailyView();
    }
  }, [userId, selectedDate]);

  // Handle import completion
  const handleImportComplete = () => {
    fetchScheduleBlocks();
    fetchDailyView();
    setShowImport(false);
  };

  // Add schedule block
  const addScheduleBlock = async () => {
    if (!newBlock.title || !newBlock.start_time || !newBlock.end_time) {
      alert("Please fill in all required fields");
      return;
    }

    try {
      const blockData = {
        ...newBlock,
        user_id: userId,
      };

      const res = await fetch(`${API_BASE}/schedule-blocks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(blockData),
      });

      if (res.ok) {
        setNewBlock({
          title: "",
          start_time: "",
          end_time: "",
          block_type: "class",
          day_of_week: "daily",
          description: "",
          recurring: true,
        });
        setShowAddBlock(false);
        fetchScheduleBlocks();
        fetchDailyView();
      }
    } catch (error) {
      console.error("Error adding schedule block:", error);
    }
  };

  // Delete schedule block
  const deleteScheduleBlock = async (blockId) => {
    try {
      const res = await fetch(`${API_BASE}/schedule-blocks/${blockId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchScheduleBlocks();
        fetchDailyView();
      }
    } catch (error) {
      console.error("Error deleting schedule block:", error);
    }
  };

  // Auto-schedule tasks
  const autoScheduleTasks = async () => {
    setAutoScheduleLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auto-schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          target_date: selectedDate,
        }),
      });

      if (res.ok) {
        const data = await res.json();

        // Count by status for better feedback
        const scheduledByStatus = data.scheduled_tasks.reduce((acc, task) => {
          const status = task.task_status || "unknown";
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        }, {});

        const statusBreakdown = Object.entries(scheduledByStatus)
          .map(([status, count]) => `${count} ${status}`)
          .join(", ");

        alert(
          `✅ ${data.message}\n\n` +
            `📊 Scheduled Breakdown:\n` +
            `${statusBreakdown || "No tasks scheduled"}\n\n` +
            `Total Scheduled: ${data.total_scheduled} tasks\n` +
            `Total Unscheduled: ${data.total_unscheduled} tasks\n\n` +
            `💡 Tip: In-progress tasks are prioritized first!`
        );
        fetchDailyView();
      }
    } catch (error) {
      console.error("Error auto-scheduling:", error);
      alert("Failed to auto-schedule tasks");
    } finally {
      setAutoScheduleLoading(false);
    }
  };

  // Delete scheduled task
  const deleteScheduledTask = async (scheduledTaskId) => {
    try {
      const res = await fetch(
        `${API_BASE}/scheduled-tasks/${scheduledTaskId}`,
        {
          method: "DELETE",
        }
      );
      if (res.ok) {
        fetchDailyView();
      }
    } catch (error) {
      console.error("Error deleting scheduled task:", error);
    }
  };

  const getBlockColor = (blockType) => {
    const type = blockTypes.find((t) => t.value === blockType);
    return type ? type.color : "bg-gray-500";
  };

  const formatTime = (timeStr) => {
    try {
      if (timeStr.includes(":")) {
        return timeStr.slice(0, 5); // HH:MM format
      }
      return new Date(timeStr).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return timeStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-blue-600" />
            Daily Schedule Planner
          </h2>
          <p className="text-gray-600 mt-1">
            Manage your daily routine and auto-schedule tasks
          </p>
        </div>
        <div className="flex gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={() => setShowImport(!showImport)}
            className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Import
          </button>
          <button
            onClick={() => setShowAddBlock(!showAddBlock)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Block
          </button>
        </div>
      </div>

      {/* Calendar Import Section */}
      {showImport && (
        <CalendarImport
          userId={userId}
          onImportComplete={handleImportComplete}
        />
      )}

      {/* Add Schedule Block Form */}
      {showAddBlock && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Add Schedule Block
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Title (e.g., Math Class) *"
              value={newBlock.title}
              onChange={(e) =>
                setNewBlock({ ...newBlock, title: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={newBlock.block_type}
              onChange={(e) =>
                setNewBlock({ ...newBlock, block_type: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {blockTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>

            <input
              type="time"
              value={newBlock.start_time}
              onChange={(e) =>
                setNewBlock({ ...newBlock, start_time: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <input
              type="time"
              value={newBlock.end_time}
              onChange={(e) =>
                setNewBlock({ ...newBlock, end_time: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={newBlock.day_of_week}
              onChange={(e) =>
                setNewBlock({ ...newBlock, day_of_week: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {daysOfWeek.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </select>

            <textarea
              placeholder="Description (optional)"
              value={newBlock.description}
              onChange={(e) =>
                setNewBlock({ ...newBlock, description: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 md:col-span-2"
              rows="2"
            />
          </div>

          <div className="flex gap-3 mt-4">
            <button
              onClick={addScheduleBlock}
              className="bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              Save Block
            </button>
            <button
              onClick={() => setShowAddBlock(false)}
              className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Auto-Schedule Button */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl shadow-lg p-6 border border-purple-200">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              Intelligent Task Scheduling
            </h3>
            <p className="text-gray-600 text-sm mt-1">
              Automatically allocate your pending tasks into free time slots
              based on priority and deadlines
            </p>
          </div>
          <button
            onClick={autoScheduleTasks}
            disabled={autoScheduleLoading}
            className="bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {autoScheduleLoading ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Scheduling...
              </>
            ) : (
              <>
                <Zap className="w-5 h-5" />
                Auto-Schedule Tasks
              </>
            )}
          </button>
        </div>
      </div>

      {/* Daily Schedule View */}
      {loading ? (
        <div className="text-center py-12">
          <Loader className="w-8 h-8 animate-spin mx-auto text-blue-500" />
          <p className="text-gray-600 mt-2">Loading schedule...</p>
        </div>
      ) : dailyView ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Timeline View */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Schedule for {new Date(selectedDate).toLocaleDateString()}
            </h3>

            <div className="space-y-3">
              {dailyView.timeline && dailyView.timeline.length > 0 ? (
                dailyView.timeline.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border-l-4 transition-all duration-200 hover:shadow-lg hover:scale-[1.01] ${
                      item.type === "block"
                        ? `${getBlockColor(item.block_type)} bg-opacity-10`
                        : item.type === "task"
                        ? "border-green-500 bg-gradient-to-r from-green-50 to-white"
                        : "border-gray-300 bg-gradient-to-r from-gray-50 to-white hover:border-green-400 group"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-800">
                            {formatTime(item.start_time)} -{" "}
                            {formatTime(item.end_time)}
                          </span>
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${
                              item.type === "block"
                                ? "bg-blue-100 text-blue-700"
                                : item.type === "task"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {item.type === "block"
                              ? item.block_type
                              : item.type === "task"
                              ? "Task"
                              : "Free"}
                          </span>
                        </div>
                        <p className="text-gray-800 font-medium mt-1">
                          {item.title}
                        </p>
                        {item.type === "free" && (
                          <div className="group">
                            <p className="text-gray-600 text-sm">
                              {item.duration_minutes} minutes available
                            </p>
                            <button
                              onClick={() => {
                                // Quick task scheduling functionality
                                const taskTitle = prompt("Enter task title:");
                                if (taskTitle) {
                                  alert(
                                    `Task "${taskTitle}" scheduled for ${item.start_time}`
                                  );
                                  // You can integrate with your task scheduling API here
                                }
                              }}
                              className="opacity-0 group-hover:opacity-100 transition-all mt-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white text-xs px-3 py-1.5 rounded-md font-semibold flex items-center gap-1 shadow-md"
                            >
                              <Plus className="w-3 h-3" />
                              Quick Add Task
                            </button>
                          </div>
                        )}
                        {item.type === "task" && item.priority && (
                          <span
                            className={`text-xs px-2 py-1 rounded-full mt-2 inline-block ${
                              item.priority >= 4
                                ? "bg-red-100 text-red-700"
                                : item.priority === 3
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            Priority: {item.priority}
                          </span>
                        )}
                      </div>
                      {item.type === "block" && (
                        <button
                          onClick={() =>
                            deleteScheduleBlock(
                              scheduleBlocks.find((b) => b.title === item.title)
                                ?.id
                            )
                          }
                          className="text-red-400 hover:text-red-600 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No schedule for this day</p>
                  <p className="text-sm mt-1">
                    Add schedule blocks to see your timeline
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Statistics Panel */}
          <div className="space-y-6">
            {/* Stats Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Daily Statistics
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Free Time</span>
                  <span className="font-bold text-green-600">
                    {dailyView.statistics?.total_free_minutes || 0} min
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Scheduled Tasks</span>
                  <span className="font-bold text-blue-600">
                    {dailyView.statistics?.num_scheduled_tasks || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Task Time</span>
                  <span className="font-bold text-purple-600">
                    {dailyView.statistics?.total_scheduled_minutes || 0} min
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Free Slots</span>
                  <span className="font-bold text-yellow-600">
                    {dailyView.statistics?.num_free_slots || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* All Schedule Blocks */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                All Schedule Blocks
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {scheduleBlocks.length > 0 ? (
                  scheduleBlocks.map((block) => (
                    <div
                      key={block.id}
                      className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-800">
                            {block.title}
                          </p>
                          <p className="text-sm text-gray-600">
                            {formatTime(block.start_time)} -{" "}
                            {formatTime(block.end_time)}
                          </p>
                          <span
                            className={`text-xs px-2 py-1 rounded-full mt-1 inline-block ${getBlockColor(
                              block.block_type
                            )} bg-opacity-20`}
                          >
                            {block.day_of_week || "daily"}
                          </span>
                        </div>
                        <button
                          onClick={() => deleteScheduleBlock(block.id)}
                          className="text-red-400 hover:text-red-600 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-sm text-center py-4">
                    No schedule blocks yet
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No schedule data available</p>
        </div>
      )}
    </div>
  );
};

export default ScheduleManager;
