import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { CABIN_URL, type LoginUser } from "./api/client";
import { getStoredUser, getToken } from "./auth/storage";
import OwnerDashboardPage from "./pages/OwnerDashboardPage";
import LoginPage from "./pages/LoginPage";

function Protected({ children }: { children: React.ReactNode }) {
  if (!getToken()) return <Navigate to="/login" replace />;
  return children;
}

function OwnerOnly({ children }: { children: React.ReactNode }) {
  const user = getStoredUser<LoginUser>();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "owner") {
    return <Away to={CABIN_URL} />;
  }
  return children;
}

function Away({ to }: { to: string }) {
  useEffect(() => {
    window.location.assign(to);
  }, [to]);
  return null;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <Protected>
            <OwnerOnly>
              <OwnerDashboardPage />
            </OwnerOnly>
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}