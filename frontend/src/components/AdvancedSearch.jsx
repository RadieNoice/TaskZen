import React, { useState } from "react";
import {
  Search,
  Filter,
  X,
  Calendar,
  Flag,
  Tag,
  SortAsc,
  SortDesc,
} from "lucide-react";

const AdvancedSearch = ({ tasks, onFilteredResults }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    status: [],
    priority: [],
    deadlineRange: "all", // all, today, week, month, overdue
    sortBy: "created", // created, deadline, priority, title
    sortOrder: "desc", // asc, desc
  });

  const statusOptions = [
    { value: "todo", label: "To Do", color: "bg-gray-500" },
    { value: "in_progress", label: "In Progress", color: "bg-blue-500" },
    { value: "done", label: "Done", color: "bg-green-500" },
    { value: "skipped", label: "Skipped", color: "bg-red-500" },
  ];

  const priorityOptions = [
    { value: 1, label: "Very Low", color: "bg-gray-400" },
    { value: 2, label: "Low", color: "bg-blue-400" },
    { value: 3, label: "Medium", color: "bg-yellow-400" },
    { value: 4, label: "High", color: "bg-orange-400" },
    { value: 5, label: "Critical", color: "bg-red-400" },
  ];

  const handleSearch = (query) => {
    setSearchQuery(query);
    applyFilters(query, filters);
  };

  const toggleFilter = (filterType, value) => {
    const newFilters = { ...filters };
    if (newFilters[filterType].includes(value)) {
      newFilters[filterType] = newFilters[filterType].filter(
        (v) => v !== value
      );
    } else {
      newFilters[filterType] = [...newFilters[filterType], value];
    }
    setFilters(newFilters);
    applyFilters(searchQuery, newFilters);
  };

  const updateFilter = (filterType, value) => {
    const newFilters = { ...filters, [filterType]: value };
    setFilters(newFilters);
    applyFilters(searchQuery, newFilters);
  };

  const applyFilters = (query, currentFilters) => {
    let filtered = [...tasks];

    // Text search
    if (query) {
      const lowerQuery = query.toLowerCase();
      filtered = filtered.filter(
        (task) =>
          task.title?.toLowerCase().includes(lowerQuery) ||
          task.description?.toLowerCase().includes(lowerQuery)
      );
    }

    // Status filter
    if (currentFilters.status.length > 0) {
      filtered = filtered.filter((task) =>
        currentFilters.status.includes(task.status)
      );
    }

    // Priority filter
    if (currentFilters.priority.length > 0) {
      filtered = filtered.filter((task) =>
        currentFilters.priority.includes(task.priority)
      );
    }

    // Deadline filter
    if (currentFilters.deadlineRange !== "all") {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const monthFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

      filtered = filtered.filter((task) => {
        if (!task.deadline) return false;
        const deadline = new Date(task.deadline);

        switch (currentFilters.deadlineRange) {
          case "today":
            return deadline <= today;
          case "week":
            return deadline <= weekFromNow;
          case "month":
            return deadline <= monthFromNow;
          case "overdue":
            return deadline < now;
          default:
            return true;
        }
      });
    }

    // Sorting
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (currentFilters.sortBy) {
        case "deadline":
          aValue = a.deadline ? new Date(a.deadline) : new Date(9999, 11, 31);
          bValue = b.deadline ? new Date(b.deadline) : new Date(9999, 11, 31);
          break;
        case "priority":
          aValue = a.priority || 3;
          bValue = b.priority || 3;
          break;
        case "title":
          aValue = a.title?.toLowerCase() || "";
          bValue = b.title?.toLowerCase() || "";
          break;
        case "created":
        default:
          aValue = new Date(a.created_at || 0);
          bValue = new Date(b.created_at || 0);
      }

      if (currentFilters.sortOrder === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    onFilteredResults(filtered);
  };

  const clearFilters = () => {
    const resetFilters = {
      status: [],
      priority: [],
      deadlineRange: "all",
      sortBy: "created",
      sortOrder: "desc",
    };
    setFilters(resetFilters);
    setSearchQuery("");
    applyFilters("", resetFilters);
  };

  const activeFilterCount =
    filters.status.length +
    filters.priority.length +
    (filters.deadlineRange !== "all" ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search tasks..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`absolute right-3 top-1/2 transform -translate-y-1/2 p-1 rounded-md transition-colors ${
            showFilters
              ? "bg-blue-100 text-blue-600"
              : "text-gray-400 hover:text-gray-600"
          }`}
        >
          <Filter className="w-5 h-5" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-gray-50 rounded-lg p-4 space-y-4 border border-gray-200 fade-in">
          {/* Status Filter */}
          <div>
            <label className="text-sm font-semibold text-gray-700 mb-2 block">
              Status
            </label>
            <div className="flex flex-wrap gap-2">
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => toggleFilter("status", option.value)}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                    filters.status.includes(option.value)
                      ? `${option.color} text-white`
                      : "bg-white text-gray-700 border border-gray-300 hover:border-gray-400"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Priority Filter */}
          <div>
            <label className="text-sm font-semibold text-gray-700 mb-2 block">
              Priority
            </label>
            <div className="flex flex-wrap gap-2">
              {priorityOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => toggleFilter("priority", option.value)}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                    filters.priority.includes(option.value)
                      ? `${option.color} text-white`
                      : "bg-white text-gray-700 border border-gray-300 hover:border-gray-400"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Deadline Range */}
          <div>
            <label className="text-sm font-semibold text-gray-700 mb-2 block">
              Deadline
            </label>
            <select
              value={filters.deadlineRange}
              onChange={(e) => updateFilter("deadlineRange", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Tasks</option>
              <option value="overdue">Overdue</option>
              <option value="today">Due Today</option>
              <option value="week">Due This Week</option>
              <option value="month">Due This Month</option>
            </select>
          </div>

          {/* Sort Options */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Sort By
              </label>
              <select
                value={filters.sortBy}
                onChange={(e) => updateFilter("sortBy", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="created">Created Date</option>
                <option value="deadline">Deadline</option>
                <option value="priority">Priority</option>
                <option value="title">Title</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Order
              </label>
              <button
                onClick={() =>
                  updateFilter(
                    "sortOrder",
                    filters.sortOrder === "asc" ? "desc" : "asc"
                  )
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 flex items-center justify-center gap-2 transition-colors"
              >
                {filters.sortOrder === "asc" ? (
                  <>
                    <SortAsc className="w-4 h-4" />
                    Ascending
                  </>
                ) : (
                  <>
                    <SortDesc className="w-4 h-4" />
                    Descending
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Clear Filters */}
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="w-full px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors flex items-center justify-center gap-2 font-medium"
            >
              <X className="w-4 h-4" />
              Clear All Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AdvancedSearch;
