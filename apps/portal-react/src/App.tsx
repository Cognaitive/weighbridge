import { Navigate, Route, Routes } from "react-router-dom";
import { type LoginUser } from "./api/client";
import { getStoredUser, getToken } from "./auth/storage";
import CabinPage from "./pages/CabinPage";
import LoginPage from "./pages/LoginPage";
import OwnerDashboardPage from "./pages/OwnerDashboardPage";

function RoleHome() {
  if (!getToken()) return <Navigate to="/login" replace />;
  const user = getStoredUser<LoginUser>();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "owner") return <OwnerDashboardPage />;
  return <CabinPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cabin" element={<RoleHome />} />
      <Route path="/" element={<RoleHome />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
