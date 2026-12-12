import { Navigate, Outlet } from "react-router";
import { getToken } from "../auth";

const PublicLayout = () => {
  if (getToken()) return <Navigate to="/" replace />;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <h1 className="mb-6 text-center text-3xl font-bold text-indigo-700">🎟 TicketFlow</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><Outlet /></div>
    </main>
  );
};

export default PublicLayout;
