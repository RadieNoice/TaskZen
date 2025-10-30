import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Target,
  Clock,
  CheckCircle2,
  Calendar,
  Flame,
  Award,
} from "lucide-react";

const TaskAnalytics = ({ userId }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("week"); // week, month, year

  const API_BASE = "http://localhost:8000";

  useEffect(() => {
    fetchAnalytics();
  }, [userId, timeRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // For now, we'll calculate analytics from tasks
      // Later, we'll create a dedicated analytics endpoint
      const res = await fetch(`${API_BASE}/tasks?user_id=${userId}`);
      if (res.ok) {
        const tasks = await res.json();
        calculateAnalytics(tasks);
      }
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateAnalytics = (tasks) => {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    let filteredTasks = tasks;
    if (timeRange === "week") {
      filteredTasks = tasks.filter((t) => new Date(t.created_at) >= weekAgo);
    } else if (timeRange === "month") {
      filteredTasks = tasks.filter((t) => new Date(t.created_at) >= monthAgo);
    }

    const totalTasks = filteredTasks.length;
    const completedTasks = filteredTasks.filter(
      (t) => t.status === "done"
    ).length;
    const completedTasksArray = filteredTasks.filter(
      (t) => t.status === "done"
    );
    const inProgressTasks = filteredTasks.filter(
      (t) => t.status === "in_progress"
    ).length;
    const todoTasks = filteredTasks.filter((t) => t.status === "todo").length;

    const completionRate =
      totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;

    // Priority distribution
    const priorityDistribution = [1, 2, 3, 4, 5].map((priority) => ({
      priority,
      count: filteredTasks.filter((t) => t.priority === priority).length,
    }));

    // Calculate streak (consecutive days with completed tasks)
    const completedDates = completedTasksArray.map((t) =>
      new Date(t.updated_at).toDateString()
    );
    const uniqueDates = [...new Set(completedDates)];
    const streak = calculateStreak(uniqueDates);

    // Total time spent (if duration_est is available)
    const totalMinutes = completedTasksArray.reduce(
      (sum, task) => sum + (task.duration_est || 0),
      0
    );
    const totalHours = (totalMinutes / 60).toFixed(1);

    // Weekly completion trend (last 7 days)
    const weeklyData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toDateString();
      const completedOnDay = filteredTasks.filter(
        (t) =>
          t.status === "done" &&
          new Date(t.updated_at).toDateString() === dateStr
      ).length;
      weeklyData.push({
        day: date.toLocaleDateString("en-US", { weekday: "short" }),
        count: completedOnDay,
      });
    }

    // Activity heat map (last 30 days)
    const heatMapData = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toDateString();
      const activity = filteredTasks.filter(
        (t) =>
          new Date(t.created_at).toDateString() === dateStr ||
          new Date(t.updated_at).toDateString() === dateStr
      ).length;
      heatMapData.push({
        date: dateStr,
        activity,
      });
    }

    setAnalytics({
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      completionRate,
      priorityDistribution,
      streak,
      totalHours,
      weeklyData,
      heatMapData,
    });
  };

  const calculateStreak = (dates) => {
    if (dates.length === 0) return 0;

    dates.sort((a, b) => new Date(b) - new Date(a));
    let streak = 0;
    const today = new Date().toDateString();

    for (let i = 0; i < dates.length; i++) {
      const expectedDate = new Date();
      expectedDate.setDate(expectedDate.getDate() - i);

      if (dates[i] === expectedDate.toDateString()) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-lg">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6" />
            Your Analytics
          </h2>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg px-4 py-2 text-white font-semibold focus:outline-none focus:ring-2 focus:ring-white/50"
          >
            <option value="week" className="text-gray-800">
              This Week
            </option>
            <option value="month" className="text-gray-800">
              This Month
            </option>
            <option value="year" className="text-gray-800">
              This Year
            </option>
          </select>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Completion Rate */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-100 rounded-xl p-6 shadow-md border border-green-200">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
            <span className="text-3xl font-bold text-green-600">
              {analytics.completionRate}%
            </span>
          </div>
          <p className="text-sm text-gray-600 font-semibold">Completion Rate</p>
          <p className="text-xs text-gray-500 mt-1">
            {analytics.completedTasks} of {analytics.totalTasks} tasks
          </p>
        </div>

        {/* Streak */}
        <div className="bg-gradient-to-br from-orange-50 to-red-100 rounded-xl p-6 shadow-md border border-orange-200">
          <div className="flex items-center justify-between mb-2">
            <Flame className="w-8 h-8 text-orange-600" />
            <span className="text-3xl font-bold text-orange-600">
              {analytics.streak}
            </span>
          </div>
          <p className="text-sm text-gray-600 font-semibold">Day Streak 🔥</p>
          <p className="text-xs text-gray-500 mt-1">Keep it going!</p>
        </div>

        {/* Total Time */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl p-6 shadow-md border border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-8 h-8 text-blue-600" />
            <span className="text-3xl font-bold text-blue-600">
              {analytics.totalHours}h
            </span>
          </div>
          <p className="text-sm text-gray-600 font-semibold">Total Time</p>
          <p className="text-xs text-gray-500 mt-1">Completed tasks</p>
        </div>

        {/* In Progress */}
        <div className="bg-gradient-to-br from-purple-50 to-pink-100 rounded-xl p-6 shadow-md border border-purple-200">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 text-purple-600" />
            <span className="text-3xl font-bold text-purple-600">
              {analytics.inProgressTasks}
            </span>
          </div>
          <p className="text-sm text-gray-600 font-semibold">In Progress</p>
          <p className="text-xs text-gray-500 mt-1">Active tasks</p>
        </div>
      </div>

      {/* Priority Distribution */}
      <div className="bg-white rounded-xl p-6 shadow-lg">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Target className="w-5 h-5 text-gray-600" />
          Priority Distribution
        </h3>
        <div className="space-y-3">
          {analytics.priorityDistribution.map((item) => {
            const maxCount = Math.max(
              ...analytics.priorityDistribution.map((p) => p.count),
              1
            );
            const percentage = (item.count / maxCount) * 100;
            const labels = ["Very Low", "Low", "Medium", "High", "Critical"];
            const colors = [
              "bg-gray-400",
              "bg-blue-400",
              "bg-yellow-400",
              "bg-orange-400",
              "bg-red-400",
            ];

            return (
              <div key={item.priority}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-gray-700">
                    {labels[item.priority - 1]}
                  </span>
                  <span className="text-sm font-bold text-gray-600">
                    {item.count}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full ${
                      colors[item.priority - 1]
                    } transition-all duration-500 rounded-full`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weekly Completion Trend */}
      <div className="bg-white rounded-xl p-6 shadow-lg">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-600" />
          Weekly Completion Trend
        </h3>
        <div className="flex items-end justify-between gap-3 h-48">
          {analytics.weeklyData.map((day, index) => {
            const maxCount = Math.max(
              ...analytics.weeklyData.map((d) => d.count),
              1
            );
            const heightPercent = (day.count / maxCount) * 100;

            return (
              <div
                key={index}
                className="flex-1 flex flex-col items-center gap-2"
              >
                <div className="flex-1 w-full flex items-end justify-center">
                  <div
                    className="w-full bg-gradient-to-t from-blue-500 to-blue-400 rounded-t-lg transition-all duration-500 hover:from-blue-600 hover:to-blue-500 relative group"
                    style={{
                      height: `${heightPercent}%`,
                      minHeight: day.count > 0 ? "20px" : "0px",
                    }}
                  >
                    <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {day.count} tasks
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-gray-600">
                  {day.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Activity Heat Map */}
      <div className="bg-white rounded-xl p-6 shadow-lg">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-purple-600" />
          Activity Heat Map (Last 30 Days)
        </h3>
        <div className="grid grid-cols-10 gap-2">
          {analytics.heatMapData.map((day, index) => {
            const maxActivity = Math.max(
              ...analytics.heatMapData.map((d) => d.activity),
              1
            );
            const intensity = day.activity / maxActivity;
            const colorClass =
              intensity === 0
                ? "bg-gray-100"
                : intensity < 0.25
                ? "bg-green-200"
                : intensity < 0.5
                ? "bg-green-400"
                : intensity < 0.75
                ? "bg-green-500"
                : "bg-green-600";

            return (
              <div
                key={index}
                className={`aspect-square ${colorClass} rounded-md hover:ring-2 hover:ring-purple-400 transition-all cursor-pointer group relative`}
                title={`${day.date}: ${day.activity} activities`}
              >
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                  {new Date(day.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                  : {day.activity}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-between mt-4 text-xs text-gray-600">
          <span>Less</span>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-gray-100 rounded"></div>
            <div className="w-4 h-4 bg-green-200 rounded"></div>
            <div className="w-4 h-4 bg-green-400 rounded"></div>
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <div className="w-4 h-4 bg-green-600 rounded"></div>
          </div>
          <span>More</span>
        </div>
      </div>

      {/* Task Status Donut Chart */}
      <div className="bg-white rounded-xl p-6 shadow-lg">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-600" />
          Task Status Breakdown
        </h3>
        <div className="flex flex-col md:flex-row items-center justify-center gap-8">
          {/* Donut Chart */}
          <div className="relative w-48 h-48">
            <svg className="w-48 h-48 transform -rotate-90">
              {/* Completed */}
              {analytics.completedTasks > 0 && (
                <circle
                  cx="96"
                  cy="96"
                  r="70"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="28"
                  strokeDasharray={`${
                    (analytics.completedTasks / analytics.totalTasks) * 439.8
                  } 439.8`}
                  strokeDashoffset="0"
                  className="transition-all duration-1000"
                />
              )}
              {/* In Progress */}
              {analytics.inProgressTasks > 0 && (
                <circle
                  cx="96"
                  cy="96"
                  r="70"
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="28"
                  strokeDasharray={`${
                    (analytics.inProgressTasks / analytics.totalTasks) * 439.8
                  } 439.8`}
                  strokeDashoffset={`-${
                    (analytics.completedTasks / analytics.totalTasks) * 439.8
                  }`}
                  className="transition-all duration-1000"
                />
              )}
              {/* To Do */}
              {analytics.todoTasks > 0 && (
                <circle
                  cx="96"
                  cy="96"
                  r="70"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="28"
                  strokeDasharray={`${
                    (analytics.todoTasks / analytics.totalTasks) * 439.8
                  } 439.8`}
                  strokeDashoffset={`-${
                    ((analytics.completedTasks + analytics.inProgressTasks) /
                      analytics.totalTasks) *
                    439.8
                  }`}
                  className="transition-all duration-1000"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-gray-900">
                {analytics.totalTasks}
              </span>
              <span className="text-xs text-gray-600 font-medium">
                Total Tasks
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <div>
                <p className="text-sm font-semibold text-gray-800">Completed</p>
                <p className="text-xs text-gray-600">
                  {analytics.completedTasks} tasks (
                  {(
                    (analytics.completedTasks / analytics.totalTasks) *
                    100
                  ).toFixed(0)}
                  %)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 bg-blue-500 rounded"></div>
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  In Progress
                </p>
                <p className="text-xs text-gray-600">
                  {analytics.inProgressTasks} tasks (
                  {(
                    (analytics.inProgressTasks / analytics.totalTasks) *
                    100
                  ).toFixed(0)}
                  %)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 bg-yellow-500 rounded"></div>
              <div>
                <p className="text-sm font-semibold text-gray-800">To Do</p>
                <p className="text-xs text-gray-600">
                  {analytics.todoTasks} tasks (
                  {((analytics.todoTasks / analytics.totalTasks) * 100).toFixed(
                    0
                  )}
                  %)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Achievement Badge */}
      {analytics.streak >= 7 && (
        <div className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-xl p-6 text-white shadow-lg transform hover:scale-105 transition-transform">
          <div className="flex items-center gap-4">
            <Award className="w-16 h-16" />
            <div>
              <h3 className="text-xl font-bold">Week Warrior! 🏆</h3>
              <p className="text-sm opacity-90">
                You've maintained a {analytics.streak}-day streak. Amazing work!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskAnalytics;
