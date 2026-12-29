import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, MessageSquare, Send, Trash2 } from "lucide-react";
import { commentsAPI, tasksAPI } from "../services/api";
import GlassCard from "../components/common/GlassCard";

export default function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadTask = async () => {
    setLoading(true);
    try {
      const [tRes, cRes] = await Promise.all([tasksAPI.get(id), commentsAPI.list(id)]);
      setTask(tRes.data);
      setComments(Array.isArray(cRes.data) ? cRes.data : cRes.data?.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTask(); }, [id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await commentsAPI.create(id, { content: commentText.trim() });
      setCommentText("");
      await loadTask();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await commentsAPI.remove(commentId);
      await loadTask();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p className="text-sm text-slate-400">Loading task details...</p>;
  if (!task) return <p className="text-sm text-rose-400">{error || "Task not found."}</p>;

  return (
    <div className="space-y-6 max-w-4xl">
      <button onClick={() => navigate("/tasks")} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to Tasks
      </button>
      {error && <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3 text-sm text-rose-300">{error}</div>}
      <GlassCard>
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <h1 className="text-2xl font-bold text-white">{task.title}</h1>
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-600/20 text-purple-300 border border-purple-500/40">{task.status}</span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed mb-6">{task.description || "No description provided."}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-slate-400 pt-4 border-t border-slate-800">
          <div><span className="block text-slate-500 mb-1">Priority</span>{task.priority || "Medium"}</div>
          <div><span className="block text-slate-500 mb-1">Due Date</span>{task.due_date || "—"}</div>
          <div><span className="block text-slate-500 mb-1">Created</span>{task.created_at ? new Date(task.created_at).toLocaleDateString() : "—"}</div>
        </div>
      </GlassCard>
      <GlassCard>
        <h2 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
          <MessageSquare className="h-4 w-4 text-cyan-400" /> Comments ({comments.length})
        </h2>
        <form onSubmit={handleAddComment} className="flex gap-2 mb-6">
          <input type="text" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment..." className="flex-1 rounded-xl bg-slate-900/70 border border-slate-700/70 px-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-sm font-semibold text-white flex items-center gap-1.5">
            <Send className="h-3.5 w-3.5" /> Post
          </button>
        </form>
        <div className="space-y-3">
          {comments.map((c) => {
            const cid = c.id || c._id;
            return (
              <div key={cid} className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 flex justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-200">{c.content || c.text}</p>
                  <p className="text-xs text-slate-500 mt-1">{c.created_at ? new Date(c.created_at).toLocaleString() : ""}</p>
                </div>
                <button onClick={() => handleDeleteComment(cid)} className="text-slate-500 hover:text-rose-400 self-start">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
          {comments.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No comments yet.</p>}
        </div>
      </GlassCard>
    </div>
  );
}
