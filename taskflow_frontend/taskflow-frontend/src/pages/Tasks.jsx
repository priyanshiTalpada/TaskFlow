import { useEffect, useMemo, useState } from "react";
import api, { projectsAPI, tasksAPI } from "../services/api";

const INITIAL_FORM = {
  title: "",
  description: "",
  project_id: "",
  status: "todo",
  priority: "medium",
  due_date: "",
};

const STATUS_COLUMNS = [
  { key: "todo", label: "Todo" },
  { key: "in_progress", label: "In Progress" },
  { key: "review", label: "Review" },
  { key: "done", label: "Done" },
];

const PRIORITY_OPTIONS = ["low", "medium", "high"];

function normalizeStatus(value) {
  const v = String(value || "todo")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (v === "pending" || v === "open" || v === "new") return "todo";
  if (v === "inprogress" || v === "doing") return "in_progress";
  if (v === "in_review" || v === "qa") return "review";
  if (v === "completed" || v === "complete" || v === "closed") return "done";
  return v;
}

function normalizePriority(value) {
  return String(value || "medium").trim().toLowerCase();
}

function formatApiError(err) {
  const detail = err?.response?.data?.detail ?? err?.response?.data?.message;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        const loc = Array.isArray(item?.loc) ? item.loc.slice(1).join(".") : "";
        return loc ? `${loc}: ${item.msg}` : item?.msg || JSON.stringify(item);
      })
      .join(" | ");
  }
  if (detail && typeof detail === "object") return JSON.stringify(detail);
  return err?.message || "Something went wrong. Please try again.";
}

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);

  const [view, setView] = useState("board");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterProject, setFilterProject] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [projectsRes, tasksRes] = await Promise.all([
        projectsAPI?.list ? projectsAPI.list() : api.get("/api/v1/projects"),
        tasksAPI?.list ? tasksAPI.list() : api.get("/api/v1/tasks"),
      ]);

      const projectList = Array.isArray(projectsRes?.data)
        ? projectsRes.data
        : projectsRes?.data?.items || projectsRes?.data?.projects || [];

      const taskList = Array.isArray(tasksRes?.data)
        ? tasksRes.data
        : tasksRes?.data?.items || tasksRes?.data?.tasks || [];

      setProjects(projectList);
      setTasks(taskList);

      setForm((prev) => ({
        ...prev,
        project_id: prev.project_id || projectList[0]?._id || projectList[0]?.id || "",
      }));
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleCreate(e) {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setError("Please enter a task title.");
      return;
    }

    setSubmitting(true);
    setError("");

    const payload = {
      title,
      project_id: form.project_id || undefined,
      status: normalizeStatus(form.status),
      priority: normalizePriority(form.priority),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      ...(form.due_date ? { due_date: form.due_date } : {}),
    };

    try {
      const res = tasksAPI?.create
        ? await tasksAPI.create(payload)
        : await api.post("/api/v1/tasks", payload);

      const created = res?.data?.task || res?.data;
      if (created && (created._id || created.id || created.title)) {
        setTasks((prev) => [created, ...prev]);
      } else {
        await loadData();
      }

      setForm((prev) => ({
        ...INITIAL_FORM,
        project_id: prev.project_id,
      }));
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        !search.trim() ||
        String(task.title || "")
          .toLowerCase()
          .includes(search.trim().toLowerCase());

      const matchesStatus =
        !filterStatus || normalizeStatus(task.status) === normalizeStatus(filterStatus);

      const matchesPriority =
        !filterPriority ||
        normalizePriority(task.priority) === normalizePriority(filterPriority);

      const taskProjectId = String(task.project_id || task.projectId || "");
      const matchesProject = !filterProject || taskProjectId === String(filterProject);

      return matchesSearch && matchesStatus && matchesPriority && matchesProject;
    });
  }, [tasks, search, filterStatus, filterPriority, filterProject]);

  return (
    <div className="space-y-6 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Tasks</h1>
          <p className="text-sm text-slate-600">
            Manage workflow across list and Kanban views
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setView("board")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              view === "board"
                ? "bg-violet-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Board
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              view === "list"
                ? "bg-violet-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            List
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-6"
      >
        <input
          type="text"
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="Task title..."
          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-600 focus:bg-white md:col-span-2"
        />

        <select
          name="project_id"
          value={form.project_id}
          onChange={handleChange}
          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-600 focus:bg-white"
        >
          <option value="">Select project</option>
          {projects.map((project) => {
            const id = project._id || project.id;
            return (
              <option key={id} value={id}>
                {project.name || project.title}
              </option>
            );
          })}
        </select>

        <select
          name="status"
          value={form.status}
          onChange={handleChange}
          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-600 focus:bg-white"
        >
          {STATUS_COLUMNS.map((col) => (
            <option key={col.key} value={col.key}>
              {col.label}
            </option>
          ))}
        </select>

        <select
          name="priority"
          value={form.priority}
          onChange={handleChange}
          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-600 focus:bg-white"
        >
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p[0].toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <input
            type="date"
            name="due_date"
            value={form.due_date}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-600 focus:bg-white"
          />
          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
          >
            {submitting ? "Adding..." : "+ Add Task"}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search keyword..."
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-600"
        />

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-600"
        >
          <option value="">All statuses</option>
          {STATUS_COLUMNS.map((col) => (
            <option key={col.key} value={col.key}>
              {col.label}
            </option>
          ))}
        </select>

        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-600"
        >
          <option value="">All priorities</option>
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p[0].toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>

        <select
          value={filterProject}
          onChange={(e) => setFilterProject(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-600"
        >
          <option value="">All projects</option>
          {projects.map((project) => {
            const id = project._id || project.id;
            return (
              <option key={id} value={id}>
                {project.name || project.title}
              </option>
            );
          })}
        </select>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Loading tasks...
        </div>
      ) : view === "board" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {STATUS_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter(
              (t) => normalizeStatus(t.status) === col.key
            );
            return (
              <div
                key={col.key}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">{col.label}</span>
                  <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((task) => (
                    <div
                      key={task._id || task.id || task.title}
                      className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
                    >
                      <p className="text-sm font-medium text-slate-900">{task.title}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Priority: {normalizePriority(task.priority)}
                        {task.due_date ? ` · Due ${task.due_date}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredTasks.map((task) => (
            <div
              key={task._id || task.id || task.title}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">{task.title}</p>
                <p className="text-xs text-slate-500">
                  {normalizeStatus(task.status)} · {normalizePriority(task.priority)}
                </p>
              </div>
              {task.due_date && (
                <span className="text-xs text-slate-500">{task.due_date}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}