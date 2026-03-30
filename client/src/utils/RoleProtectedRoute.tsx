import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../redux/slices/userSlice";
import { roleMatchesAllowed } from "./roles";

interface RoleProtectedRouteProps {
  allowedRoles: string[];
}

const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({ allowedRoles }) => {
  const currentUser = useSelector(selectCurrentUser);
  const role = currentUser?.role;

  if (!currentUser || !role) {
    return <Navigate to="/login" replace />;
  }

  if (!roleMatchesAllowed(role, allowedRoles)) {
    return <Navigate to="/access-denied" replace />;
  }

  return <Outlet />;
};

export default RoleProtectedRoute;
