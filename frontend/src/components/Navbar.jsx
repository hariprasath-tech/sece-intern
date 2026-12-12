import { Link, NavLink, useNavigate } from "react-router";
import { clearSession, getUser } from "../auth";
import { disconnectSocket } from "../socket";

const link = ({ isActive }) => `rounded-md px-3 py-2 text-sm font-semibold ${isActive ? "bg-indigo-100 text-indigo-700" : "text-slate-600 hover:text-indigo-700"}`;

const Navbar = () => {
  const navigate = useNavigate();
  const user = getUser();
  const logout = () => {
    clearSession();
    disconnectSocket();
    navigate("/login", { replace: true });
  };
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <Link to="/" className="text-lg font-bold text-indigo-700">🎟 TicketFlow</Link>
        <div className="flex items-center gap-1">
          <NavLink to="/" end className={link}>Events</NavLink>
          <NavLink to="/bookings" className={link}>My bookings</NavLink>
          {user?.role === "admin" && <NavLink to="/admin" className={link}>Admin</NavLink>}
          <span className="mx-2 hidden text-sm text-slate-500 sm:inline">{user?.name}</span>
          <button onClick={logout} className="rounded-md border border-indigo-600 px-3 py-1.5 text-sm font-semibold text-indigo-700">Log out</button>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
