// API Configuration for TaskZen
// When running in Docker, API requests go through Nginx proxy at /api
// When running locally, use localhost:8000 directly

export const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";
