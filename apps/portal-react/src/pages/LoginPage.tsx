import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CABIN_URL, login } from "../api/client";
import { saveSession } from "../auth/storage";

export default function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { token, user } = await login(username, password);
      if (user.role !== "owner") {
        window.location.assign(CABIN_URL);
        return;
      }
      saveSession(token, user);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-panel">
        <div className="brand-block">
          <div className="brand-mark">WB</div>
          <h1>Weighbridge</h1>
          <p className="brand-tag">Outlet overview &amp; ticket history</p>
        </div>
        <form className="login-form" onSubmit={onSubmit}>
          {error && <p className="error">{error}</p>}
          <label>
            Username
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder="Your account"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </label>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}