import { Menu, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/tasks?q=${encodeURIComponent(search.trim())}`);
    }
  };

  const displayName = user?.name || user?.full_name || user?.email?.split("@")[0] || "User";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <header className="h-16 sticky top-0 z-20 glass-panel border-b border-slate-800/70 px-4 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
        >
          <Menu className="h-5 w-5" />
        </button>
        <form onSubmit={handleSearch} className="relative flex-1 hidden sm:block">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full bg-slate-900/70 border border-slate-700/60 rounded-xl pl-9 pr-4 py-1.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-purple-500/70 transition-colors"
          />
        </form>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-xs text-slate-400 hidden md:inline">{today}</span>
        <button
          onClick={() => navigate("/profile")}
          className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-800/60 transition-colors"
        >
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white">
            {initial}
          </div>
          <span className="text-sm font-medium text-slate-200 hidden sm:inline">{displayName}</span>
        </button>
      </div>
    </header>
  );
}
