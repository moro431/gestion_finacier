import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../redux/slices/userSlice";
import { getDefaultRouteForRole } from "./roles";

const RedirectByRole = () => {
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);

  useEffect(() => {
    if (!currentUser) {
      navigate("/login", { replace: true });
      return;
    }

    navigate(getDefaultRouteForRole(currentUser.role), { replace: true });
  }, [currentUser, navigate]);

  return null;
};

export default RedirectByRole;
