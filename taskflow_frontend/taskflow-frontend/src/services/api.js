import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("taskflow_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject(
        new Error("Network error: Cannot reach TaskFlow backend server.")
      );
    }
    const { status, data } = error.response;
    if (status === 401) {
      localStorage.removeItem("taskflow_token");
      if (
        !window.location.pathname.startsWith("/login") &&
        !window.location.pathname.startsWith("/register")
      ) {
        window.location.href = "/login";
      }
    }
    let message = "Something went wrong. Please try again.";
    if (typeof data?.detail === "string") {
      message = data.detail;
    } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      message = data.detail[0].msg;
    } else if (data?.message) {
      message = data.message;
    } else if (status === 403) {
      message = "You do not have permission to perform this action.";
    }
    return Promise.reject(new Error(message));
  }
);

export const authAPI = {
  register: (payload) => api.post("/api/v1/auth/register", payload),
  login: (payload) => api.post("/api/v1/auth/login", payload),
  me: () => api.get("/api/v1/auth/me"),
};

export const projectsAPI = {
  list: (params) => api.get("/api/v1/projects", { params }),
  create: (payload) => api.post("/api/v1/projects", payload),
  get: (id) => api.get(`/api/v1/projects/${id}`),
  update: (id, payload) => api.patch(`/api/v1/projects/${id}`, payload),
  remove: (id) => api.delete(`/api/v1/projects/${id}`),
};

export const tasksAPI = {
  list: (params) => api.get("/api/v1/tasks", { params }),
  create: (payload) => api.post("/api/v1/tasks", payload),
  get: (id) => api.get(`/api/v1/tasks/${id}`),
  update: (id, payload) => api.patch(`/api/v1/tasks/${id}`, payload),
  remove: (id) => api.delete(`/api/v1/tasks/${id}`),
};

export const commentsAPI = {
  list: (taskId) => api.get(`/api/v1/tasks/${taskId}/comments`),
  create: (taskId, payload) => api.post(`/api/v1/tasks/${taskId}/comments`, payload),
  remove: (commentId) => api.delete(`/api/v1/comments/${commentId}`),
};

export const healthAPI = {
  check: () => api.get("/health"),
};

export default api;
