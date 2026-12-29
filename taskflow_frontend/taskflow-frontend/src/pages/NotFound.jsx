import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#070912] text-center p-6">
      <h1 className="text-6xl font-bold text-purple-500 mb-2">404</h1>
      <p className="text-slate-400 mb-6">The page you're looking for doesn't exist.</p>
      <Link to="/" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-sm font-semibold text-white">
        Return to Dashboard
      </Link>
    </div>
  );
}
