import React, { useState } from "react";
import {
  Upload,
  Calendar,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  Download,
  Loader,
} from "lucide-react";

const CalendarImport = ({ userId, onImportComplete }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [importing, setImporting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [error, setError] = useState(null);
  const [mergeStrategy, setMergeStrategy] = useState("skip_duplicates");
  const [skipAllDay, setSkipAllDay] = useState(true);

  const API_BASE = "http://localhost:8000";

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (!file.name.endsWith(".ics")) {
        setError("Please select a .ics calendar file");
        return;
      }
      setSelectedFile(file);
      setError(null);
      setPreviewData(null);
      setImportResult(null);
    }
  };

  const handlePreview = async () => {
    if (!selectedFile) return;

    setPreviewing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(
        `${API_BASE}/preview-calendar-import?user_id=${userId}&skip_all_day=${skipAllDay}`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to preview calendar");
      }

      const data = await response.json();
      setPreviewData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setPreviewing(false);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) return;

    setImporting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(
        `${API_BASE}/import-calendar?user_id=${userId}&merge_strategy=${mergeStrategy}&skip_all_day=${skipAllDay}`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to import calendar");
      }

      const data = await response.json();
      setImportResult(data);

      // Notify parent component to refresh schedule
      if (onImportComplete) {
        onImportComplete();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  const resetImport = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setImportResult(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <Upload className="w-5 h-5 text-blue-600" />
            Import Calendar
          </h3>
          <p className="text-gray-600 text-sm mt-1">
            Import events from Google Calendar, Outlook, or Apple Calendar (.ics
            files)
          </p>
        </div>
      </div>

      {/* Import Success Message */}
      {importResult && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-semibold text-green-800">
                Import Successful!
              </h4>
              <p className="text-green-700 text-sm mt-1">
                {importResult.message}
              </p>
              <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white rounded p-2 text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {importResult.summary?.blocks_inserted || 0}
                  </p>
                  <p className="text-xs text-gray-600">Imported</p>
                </div>
                <div className="bg-white rounded p-2 text-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {importResult.summary?.recurring_blocks || 0}
                  </p>
                  <p className="text-xs text-gray-600">Recurring</p>
                </div>
                <div className="bg-white rounded p-2 text-center">
                  <p className="text-2xl font-bold text-yellow-600">
                    {importResult.summary?.duplicates_skipped || 0}
                  </p>
                  <p className="text-xs text-gray-600">Skipped</p>
                </div>
                <div className="bg-white rounded p-2 text-center">
                  <p className="text-2xl font-bold text-red-600">
                    {importResult.summary?.error_count || 0}
                  </p>
                  <p className="text-xs text-gray-600">Errors</p>
                </div>
              </div>
              <button
                onClick={resetImport}
                className="mt-3 text-green-700 hover:text-green-800 text-sm font-medium"
              >
                Import Another Calendar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-semibold text-red-800">Import Error</h4>
              <p className="text-red-700 text-sm mt-1">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* File Upload Section */}
      {!importResult && (
        <>
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Calendar File (.ics)
            </label>
            <div className="relative">
              <input
                type="file"
                accept=".ics"
                onChange={handleFileSelect}
                className="hidden"
                id="calendar-file-input"
              />
              <label
                htmlFor="calendar-file-input"
                className="flex items-center justify-center w-full px-4 py-8 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
              >
                <div className="text-center">
                  <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-700 font-medium">
                    {selectedFile
                      ? selectedFile.name
                      : "Click to select calendar file"}
                  </p>
                  <p className="text-gray-500 text-sm mt-1">
                    Supports .ics files from Google, Outlook, Apple Calendar
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Import Options */}
          {selectedFile && (
            <div className="mb-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Merge Strategy
                </label>
                <select
                  value={mergeStrategy}
                  onChange={(e) => setMergeStrategy(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="skip_duplicates">
                    Skip Duplicates (Recommended)
                  </option>
                  <option value="merge_all">
                    Import All (Allow Duplicates)
                  </option>
                  <option value="replace">Replace Existing</option>
                </select>
                <p className="text-gray-500 text-xs mt-1">
                  {mergeStrategy === "skip_duplicates" &&
                    "Don't import events that match existing schedule blocks"}
                  {mergeStrategy === "merge_all" &&
                    "Import all events, even if duplicates exist"}
                  {mergeStrategy === "replace" &&
                    "Replace matching existing blocks with imported ones"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="skip-all-day"
                  checked={skipAllDay}
                  onChange={(e) => setSkipAllDay(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="skip-all-day" className="text-sm text-gray-700">
                  Skip all-day events
                </label>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {selectedFile && !previewData && (
            <div className="flex gap-3">
              <button
                onClick={handlePreview}
                disabled={previewing}
                className="flex-1 bg-blue-100 hover:bg-blue-200 text-blue-700 px-6 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {previewing ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <FileText className="w-5 h-5" />
                    Preview Import
                  </>
                )}
              </button>
              <button
                onClick={handleImport}
                disabled={importing}
                className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {importing ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    Import Now
                  </>
                )}
              </button>
            </div>
          )}

          {/* Preview Section */}
          {previewData && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-800 mb-3">
                  Import Preview
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                  <div className="bg-white rounded p-3 text-center">
                    <p className="text-2xl font-bold text-blue-600">
                      {previewData.summary?.total_blocks || 0}
                    </p>
                    <p className="text-xs text-gray-600">Total Blocks</p>
                  </div>
                  <div className="bg-white rounded p-3 text-center">
                    <p className="text-2xl font-bold text-green-600">
                      {previewData.summary?.new_blocks || 0}
                    </p>
                    <p className="text-xs text-gray-600">New</p>
                  </div>
                  <div className="bg-white rounded p-3 text-center">
                    <p className="text-2xl font-bold text-yellow-600">
                      {previewData.summary?.potential_duplicates || 0}
                    </p>
                    <p className="text-xs text-gray-600">Duplicates</p>
                  </div>
                  <div className="bg-white rounded p-3 text-center">
                    <p className="text-2xl font-bold text-purple-600">
                      {previewData.summary?.recurring_blocks || 0}
                    </p>
                    <p className="text-xs text-gray-600">Recurring</p>
                  </div>
                </div>

                {/* By Type Breakdown */}
                {previewData.summary?.by_type && (
                  <div className="bg-white rounded p-3 mb-3">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      By Type:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(previewData.summary.by_type).map(
                        ([type, count]) => (
                          <span
                            key={type}
                            className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium"
                          >
                            {type}: {count}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Sample Events */}
                <div className="bg-white rounded p-3">
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Sample Events (first 5):
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {previewData.preview_blocks
                      ?.slice(0, 5)
                      .map((block, idx) => (
                        <div
                          key={idx}
                          className="p-2 bg-gray-50 rounded text-xs"
                        >
                          <p className="font-medium text-gray-800">
                            {block.title}
                          </p>
                          <p className="text-gray-600">
                            {block.start_time} - {block.end_time} •{" "}
                            {block.day_of_week} • {block.block_type}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setPreviewData(null)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-3 rounded-lg font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImport}
                  disabled={importing}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {importing ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      Confirm Import
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Export Instructions */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Download className="w-4 h-4" />
          How to Export Your Calendar
        </h4>
        <div className="space-y-2 text-sm text-gray-600">
          <details className="cursor-pointer">
            <summary className="font-medium text-gray-700 hover:text-blue-600">
              📅 Google Calendar
            </summary>
            <p className="mt-2 ml-4 text-xs">
              Settings → Import & Export → Export → Download .ics file
            </p>
          </details>
          <details className="cursor-pointer">
            <summary className="font-medium text-gray-700 hover:text-blue-600">
              📧 Outlook Calendar
            </summary>
            <p className="mt-2 ml-4 text-xs">
              File → Save Calendar → Save as .ics file
            </p>
          </details>
          <details className="cursor-pointer">
            <summary className="font-medium text-gray-700 hover:text-blue-600">
              🍎 Apple Calendar
            </summary>
            <p className="mt-2 ml-4 text-xs">
              File → Export → Export Calendar → Save as .ics
            </p>
          </details>
        </div>
      </div>
    </div>
  );
};

export default CalendarImport;
