import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { FolderKanban, CheckCircle2, Clock, ListTodo, AlertCircle } from "lucide-react";
import { projectsAPI, tasksAPI } from "../services/api";
import GlassCard from "../components/common/GlassCard";
import { Skeleton } from "../components/common/Skeleton";

const STATUS_META = [
  { key: "todo", label: "Todo", color: "#94a3b8" },
  { key: "in_progress", label: "In Progress", color: "#8b5cf6" },
  { key: "review", label: "Review", color: "#f59e0b" },
  { key: "done", label: "Done", color: "#10b981" },
];

const PRIORITY_META = [
  { key: "low", label: "Low", color: "#06b6d4" },
  { key: "medium", label: "Medium", color: "#f59e0b" },
  { key: "high", label: "High", color: "#ef4444" },
];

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

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, tRes] = await Promise.all([projectsAPI.list(), tasksAPI.list()]);
        setProjects(Array.isArray(pRes.data) ? pRes.data : pRes.data?.items || []);
        setTasks(Array.isArray(tRes.data) ? tRes.data : tRes.data?.items || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => normalizeStatus(t.status) === "done").length;
    const inProgress = tasks.filter((t) => normalizeStatus(t.status) === "in_progress").length;
    const pending = tasks.filter((t) => {
      const s = normalizeStatus(t.status);
      return s === "todo" || s === "review";
    }).length;
    return { total, completed, inProgress, pending };
  }, [tasks]);

  const statusData = useMemo(
    () =>
      STATUS_META.map((item) => ({
        key: item.key,
        name: item.label,
        value: tasks.filter((t) => normalizeStatus(t.status) === item.key).length,
        color: item.color,
      })),
    [tasks]
  );

  const priorityData = useMemo(
    () =>
      PRIORITY_META.map((item) => ({
        key: item.key,
        name: item.label,
        count: tasks.filter((t) => normalizePriority(t.priority) === item.key).length,
        color: item.color,
      })),
    [tasks]
  );

  const recentTasks = useMemo(() => tasks.slice(0, 5), [tasks]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Live overview from your TaskFlow workspace
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 border border-rose-500/40 p-4 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {[
          { label: "Total Projects", value: projects.length, icon: FolderKanban, color: "text-cyan-500" },
          { label: "Total Tasks", value: stats.total, icon: ListTodo, color: "text-purple-500" },
          { label: "Completed", value: stats.completed, icon: CheckCircle2, color: "text-emerald-500" },
          { label: "In Progress", value: stats.inProgress, icon: Clock, color: "text-indigo-500" },
          { label: "Pending", value: stats.pending, icon: AlertCircle, color: "text-amber-500" },
        ].map(({ label, value, icon: Icon, color }, idx) => (
          <GlassCard key={label} delay={idx * 0.05}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</span>
              <Icon className={`h-4 w-4 ${color}`} />
            </div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
          </GlassCard>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <GlassCard>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            Task Status Distribution
          </h2>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">No tasks available yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "10px",
                      color: "#0f172a",
                    }}
                    itemStyle={{ color: "#0f172a" }}
                    labelStyle={{ color: "#0f172a", fontWeight: 600 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            Priority Distribution
          </h2>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">No tasks available yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "10px",
                      color: "#0f172a",
                    }}
                    itemStyle={{ color: "#0f172a" }}
                    labelStyle={{ color: "#0f172a", fontWeight: 600 }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {priorityData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Recently Created Tasks
          </h2>
          <Link to="/tasks" className="text-xs text-violet-600 hover:text-violet-500">
            View all
          </Link>
        </div>
        {recentTasks.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No tasks created yet. Head to Tasks to add your first one.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800/70">
            {recentTasks.map((task) => {
              const id = task.id || task._id;
              const statusKey = normalizeStatus(task.status);
              const priorityLabel = normalizePriority(task.priority);
              return (
                <Link
                  key={id}
                  to={`/tasks/${id}`}
                  className="py-3 flex items-center justify-between hover:bg-slate-100/70 dark:hover:bg-slate-800/30 px-2 rounded-lg transition"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {priorityLabel} Priority
                    </p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
                    {statusKey}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </GlassCard>
    </div>
  );
}