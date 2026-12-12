import { Navigate, Outlet, useLocation } from "react-router";
import { getToken, getUser } from "../auth";

// UI-only guard. Real authorisation is always enforced by the API.
const ProtectedRoute = ({ role }) => {
  const location = useLocation();
  if (!getToken()) return <Navigate to="/login" replace state={{ from: location }} />;
  if (role && getUser()?.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
};

export default ProtectedRoute;
