import { LogOut, Mail, Shield, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import GlassCard from "../components/common/GlassCard";

export default function Profile() {
  const { user, logout } = useAuth();
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-white">Profile</h1>
      <GlassCard className="space-y-5">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-xl font-bold text-white">
            {(user?.name || user?.full_name || user?.email || "U").charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">{user?.name || user?.full_name || "TaskFlow User"}</h2>
            <p className="text-sm text-slate-400">{user?.email}</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800/70 text-sm">
          <div className="flex items-center gap-2.5 text-slate-300"><User className="h-4 w-4 text-purple-400" /><span>{user?.name || user?.full_name || "—"}</span></div>
          <div className="flex items-center gap-2.5 text-slate-300"><Mail className="h-4 w-4 text-cyan-400" /><span>{user?.email || "—"}</span></div>
          <div className="flex items-center gap-2.5 text-slate-300"><Shield className="h-4 w-4 text-emerald-400" /><span>Role: {user?.role || "member"}</span></div>
        </div>
        <button onClick={logout} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 text-sm font-medium">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </GlassCard>
    </div>
  );
}
