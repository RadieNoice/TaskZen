import React, { useState, useEffect, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  TrendingUp,
  Brain,
  Bell,
  Settings,
  Clock,
  Tag,
  AlertCircle,
} from "lucide-react";

const PomodoroTimer = ({
  taskId,
  taskTitle,
  taskDescription,
  taskPriority,
  taskTags,
  taskDuration,
  onComplete,
  onStateChange,
}) => {
  const initialDuration = taskDuration || 25; // Use task duration or default to 25
  const [focusDuration, setFocusDuration] = useState(initialDuration); // Minutes
  const [breakDuration, setBreakDuration] = useState(5); // Minutes
  const [timeLeft, setTimeLeft] = useState(initialDuration * 60); // Convert to seconds
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  // Update timer when task changes
  useEffect(() => {
    if (taskDuration && !isActive) {
      setFocusDuration(taskDuration);
      setTimeLeft(taskDuration * 60);
    }
  }, [taskDuration, isActive]);

  // Notify parent component of state changes (throttled to avoid issues)
  useEffect(() => {
    if (onStateChange) {
      const timer = setTimeout(() => {
        onStateChange({ timeLeft, isActive, focusDuration });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [timeLeft, isActive, focusDuration]);

  useEffect(() => {
    let interval = null;

    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((time) => time - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      // Timer completed
      if (!isBreak) {
        setCompletedPomodoros((prev) => prev + 1);
        // Play notification sound
        if (typeof Audio !== "undefined") {
          const audio = new Audio("/notification.mp3");
          audio.play().catch(() => {});
        }
        // Show browser notification
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("Pomodoro Complete! 🎉", {
            body: `Great work on "${taskTitle}"! Take a 5-minute break.`,
            icon: "/logo.png",
          });
        }
        // Switch to break
        setTimeLeft(breakDuration * 60);
        setIsBreak(true);
        if (onComplete) onComplete();
      } else {
        // Break completed
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("Break Over! 💪", {
            body: "Ready for another focused session?",
            icon: "/logo.png",
          });
        }
        setTimeLeft(focusDuration * 60);
        setIsBreak(false);
        setIsActive(false);
      }
    }

    return () => clearInterval(interval);
  }, [
    isActive,
    timeLeft,
    isBreak,
    taskTitle,
    onComplete,
    focusDuration,
    breakDuration,
  ]);

  const toggleTimer = () => {
    // Request notification permission on first start
    if (
      !isActive &&
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission();
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(isBreak ? breakDuration * 60 : focusDuration * 60);
  };

  const updateSettings = (newFocus, newBreak) => {
    setFocusDuration(newFocus);
    setBreakDuration(newBreak);
    setTimeLeft(isBreak ? newBreak * 60 : newFocus * 60);
    setShowSettings(false);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const progress = isBreak
    ? ((breakDuration * 60 - timeLeft) / (breakDuration * 60)) * 100
    : ((focusDuration * 60 - timeLeft) / (focusDuration * 60)) * 100;

  return (
    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-600" />
          Pomodoro Timer
        </h3>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-full shadow-sm">
            <Trophy className="w-4 h-4 text-yellow-500" />
            <span className="text-sm font-bold text-gray-700">
              {completedPomodoros}
            </span>
          </div>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="bg-white p-2 rounded-full shadow-sm hover:shadow-md transition-all"
            title="Timer Settings"
          >
            <Settings className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="mb-4 p-4 bg-white rounded-lg shadow-md border border-purple-200">
          <h4 className="text-sm font-semibold text-gray-800 mb-3">
            Timer Settings
          </h4>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Focus Duration (minutes)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={focusDuration}
                onChange={(e) =>
                  setFocusDuration(parseInt(e.target.value) || 25)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Break Duration (minutes)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={breakDuration}
                onChange={(e) =>
                  setBreakDuration(parseInt(e.target.value) || 5)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => updateSettings(focusDuration, breakDuration)}
                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition-all text-sm"
              >
                Apply
              </button>
              <button
                onClick={() => setShowSettings(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 px-4 rounded-lg transition-all text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {taskTitle && (
        <p className="text-sm text-gray-600 mb-4 italic">Focus: {taskTitle}</p>
      )}

      <div className="relative">
        {/* Circular progress */}
        <div className="flex items-center justify-center mb-6">
          <div className="relative w-48 h-48">
            <svg className="transform -rotate-90 w-48 h-48">
              <circle
                cx="96"
                cy="96"
                r="88"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                className="text-gray-200"
              />
              <circle
                cx="96"
                cy="96"
                r="88"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                strokeDasharray={552.92}
                strokeDashoffset={552.92 - (552.92 * progress) / 100}
                className={isBreak ? "text-green-500" : "text-purple-600"}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-4xl font-bold text-gray-800">
                {formatTime(timeLeft)}
              </div>
              <div className="text-sm text-gray-500 mt-1">
                {isBreak ? "Break Time" : "Focus Time"}
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={toggleTimer}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all transform hover:scale-105 shadow-md ${
              isActive
                ? "bg-red-500 hover:bg-red-600 text-white"
                : "bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
            }`}
          >
            {isActive ? (
              <>
                <Pause className="w-5 h-5" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                Start
              </>
            )}
          </button>
          <button
            onClick={resetTimer}
            className="flex items-center gap-2 px-4 py-3 rounded-lg font-semibold bg-gray-200 hover:bg-gray-300 text-gray-700 transition-all shadow-md"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Today's Focus Time</span>
          <span className="font-bold text-purple-600">
            {completedPomodoros * focusDuration} min
          </span>
        </div>
      </div>
    </div>
  );
};

// Task Detail Panel Component
export const TaskDetailPanel = ({
  task,
  timeLeft,
  isActive,
  formatTime,
  focusDuration = 25,
}) => {
  const getPriorityColor = (priority) => {
    const colors = {
      1: "bg-gray-200 text-gray-600",
      2: "bg-blue-200 text-blue-700",
      3: "bg-yellow-200 text-yellow-700",
      4: "bg-orange-200 text-orange-700",
      5: "bg-red-200 text-red-700",
    };
    return colors[priority] || colors[3];
  };

  const getPriorityLabel = (priority) => {
    const labels = {
      1: "Very Low",
      2: "Low",
      3: "Medium",
      4: "High",
      5: "Critical",
    };
    return labels[priority] || "Medium";
  };

  // Calculate task duration and remaining time
  const taskDuration = task?.duration_est || task?.duration || focusDuration; // in minutes
  const taskDurationSeconds = taskDuration * 60;

  // Calculate time spent (task duration - remaining time)
  const timeSpent = taskDurationSeconds - timeLeft;
  const percentComplete = (timeSpent / taskDurationSeconds) * 100;

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 shadow-lg border-2 border-indigo-200 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Tag className="w-5 h-5 text-indigo-600" />
          Current Task
        </h3>
        {isActive && (
          <div className="flex items-center gap-2 bg-purple-600 text-white px-3 py-1 rounded-full shadow-md animate-pulse">
            <Clock className="w-4 h-4" />
            <span className="text-sm font-bold">Active</span>
          </div>
        )}
      </div>

      {task ? (
        <div className="flex-1 space-y-4">
          {/* Task Title */}
          <div>
            <h4 className="text-xl font-bold text-gray-900 mb-2">
              {task.title}
            </h4>
            {task.description && (
              <p className="text-sm text-gray-600 leading-relaxed">
                {task.description}
              </p>
            )}
          </div>

          {/* Priority Badge */}
          <div>
            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${getPriorityColor(
                task.priority
              )}`}
            >
              <AlertCircle className="w-3 h-3" />
              {getPriorityLabel(task.priority)} Priority
            </span>
          </div>

          {/* Live Countdown Timer - Always Visible */}
          <div
            className={`rounded-lg p-4 shadow-md border-2 ${
              isActive
                ? "bg-white border-purple-300"
                : "bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200"
            }`}
          >
            <div className="text-center">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">
                {isActive ? "Remaining Time" : "Task Duration"}
              </p>
              <div
                className={`text-5xl font-bold font-mono tracking-tight ${
                  isActive ? "text-purple-600" : "text-gray-700"
                }`}
              >
                {formatTime(timeLeft)}
              </div>
              {isActive && (
                <>
                  <div className="mt-3 bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-pink-500 h-full transition-all duration-1000 ease-linear"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, percentComplete)
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {Math.round(percentComplete)}% complete • Stay focused! 🎯
                  </p>
                </>
              )}
              {!isActive && (
                <p className="text-xs text-gray-500 mt-2">
                  Press Start to begin working on this task ⏱️
                </p>
              )}
            </div>
          </div>

          {/* Task Duration Info */}
          {task.duration_est && (
            <div className="flex items-center justify-between text-sm bg-indigo-50 rounded-lg p-3 border border-indigo-200">
              <div className="flex items-center gap-2 text-gray-700">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span>Estimated Duration:</span>
              </div>
              <span className="font-bold text-indigo-600">
                {task.duration_est} min
              </span>
            </div>
          )}

          {/* Task Tags */}
          {task.tags && task.tags.length > 0 && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">
                Tags
              </p>
              <div className="flex flex-wrap gap-2">
                {task.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded-md font-medium"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <div className="bg-gray-100 rounded-full p-6 mb-4">
            <Tag className="w-12 h-12 text-gray-400" />
          </div>
          <h4 className="text-lg font-semibold text-gray-700 mb-2">
            No Task Selected
          </h4>
          <p className="text-sm text-gray-500 max-w-xs">
            Select a task from your task board to start a focused Pomodoro
            session
          </p>
        </div>
      )}
    </div>
  );
};

export default PomodoroTimer;
