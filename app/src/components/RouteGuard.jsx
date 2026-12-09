import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/authContext";
export default function RouteGuard({ children, account = false }) {
  const { currentUser } = useAuth();
  const location = useLocation();
  if (!currentUser || (account && currentUser.isAnonymous))
    return <Navigate to="/" replace />;
  const needsScene = [
    "/drawing",
    "/SceneAreaSelect",
    "/gallery",
    "/myDrawing",
  ].includes(location.pathname);
  if (needsScene && !location.state?.selectedScene)
    return <Navigate to="/SceneSelect" state={{ mode: "drawing" }} replace />;
  if (location.pathname === "/review" && !location.state?.docId)
    return <Navigate to="/selection" replace />;
  return children;
}
