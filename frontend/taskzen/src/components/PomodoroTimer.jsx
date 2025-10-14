import React, { useState, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  TrendingUp,
  Brain,
  Bell,
} from "lucide-react";

const PomodoroTimer = ({ taskId, taskTitle, onComplete }) => {
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes in seconds
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);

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
        setTimeLeft(5 * 60);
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
        setTimeLeft(25 * 60);
        setIsBreak(false);
        setIsActive(false);
      }
    }

    return () => clearInterval(interval);
  }, [isActive, timeLeft, isBreak, taskTitle, onComplete]);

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
    setTimeLeft(isBreak ? 5 * 60 : 25 * 60);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const progress = isBreak
    ? ((5 * 60 - timeLeft) / (5 * 60)) * 100
    : ((25 * 60 - timeLeft) / (25 * 60)) * 100;

  return (
    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-600" />
          Pomodoro Timer
        </h3>
        <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-full shadow-sm">
          <Trophy className="w-4 h-4 text-yellow-500" />
          <span className="text-sm font-bold text-gray-700">
            {completedPomodoros}
          </span>
        </div>
      </div>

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
            {completedPomodoros * 25} min
          </span>
        </div>
      </div>
    </div>
  );
};

export default PomodoroTimer;
