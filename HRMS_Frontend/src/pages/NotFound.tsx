import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <div className="aurora-bg flex min-h-screen items-center justify-center p-4">
      <div className="glass-panel rounded-2xl border-white/20 !bg-slate-900/50 px-10 py-12 text-center text-white backdrop-blur-2xl">
        <h1 className="mb-2 text-5xl font-bold tracking-tight">404</h1>
        <p className="mb-6 text-base text-slate-200">Oops! Page not found</p>
        <Link
          to="/"
          className="inline-flex items-center rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:from-blue-400 hover:to-cyan-400"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
