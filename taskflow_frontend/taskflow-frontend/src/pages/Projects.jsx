import { useEffect, useState } from "react";
import { Plus, Trash2, Search, FolderKanban } from "lucide-react";
import { projectsAPI, tasksAPI } from "../services/api";
import GlassCard from "../components/common/GlassCard";

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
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

  useEffect(() => { loadData(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError("");
    try {
      await projectsAPI.create({ name: name.trim(), description: description.trim() });
      setName("");
      setDescription("");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this project? This cannot be undone.")) return;
    try {
      await projectsAPI.remove(id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered = projects.filter((p) => (p.name || "").toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Projects</h1>
          <p className="text-sm text-slate-400">Create and manage your TaskFlow projects</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="w-full rounded-xl bg-slate-900/70 border border-slate-700/70 pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>
      {error && <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3 text-sm text-rose-300">{error}</div>}
      <GlassCard>
        <form onSubmit={handleCreate} className="grid sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name"
            className="rounded-xl bg-slate-900/70 border border-slate-700/70 px-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
            required
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (optional)"
            className="rounded-xl bg-slate-900/70 border border-slate-700/70 px-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
          />
          <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 py-2 text-sm font-semibold text-white hover:opacity-95">
            <Plus className="h-4 w-4" /> New Project
          </button>
        </form>
      </GlassCard>
      {loading ? (
        <p className="text-sm text-slate-400">Loading projects...</p>
      ) : filtered.length === 0 ? (
        <GlassCard className="text-center py-12">
          <FolderKanban className="h-10 w-10 text-slate-500 mx-auto mb-3" />
          <p className="text-sm text-slate-400">No projects found.</p>
        </GlassCard>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((project) => {
            const id = project.id || project._id;
            const taskCount = tasks.filter((t) => t.project_id === id).length;
            return (
              <GlassCard key={id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">{project.name}</h3>
                    <button onClick={() => handleDelete(id)} className="text-slate-500 hover:text-rose-400 transition" title="Delete project">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-400 mt-1">{project.description || "No description provided."}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-800/70 text-xs text-slate-400">
                  <span>{taskCount} task{taskCount === 1 ? "" : "s"}</span>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
