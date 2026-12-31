import type { LoginUser } from "./client";

export const LIVE_DEMO = Boolean(import.meta.env.PROD) && !import.meta.env.VITE_API_URL;

export const DEMO_ACCOUNTS = [
  { id: 1, username: "operator", password: "operator123", role: "operator", displayName: "Cabin Operator" },
  { id: 2, username: "manager", password: "manager123", role: "manager", displayName: "Shift Manager" },
  { id: 3, username: "owner", password: "owner123", role: "owner", displayName: "Owner" },
] as const;

export const DEMO_TOKEN_PREFIX = "demo:";

export function isDemoToken(token: string | null | undefined): boolean {
  return Boolean(token?.startsWith(DEMO_TOKEN_PREFIX));
}

export function demoLogin(username: string, password: string): { token: string; user: LoginUser } | null {
  const match = DEMO_ACCOUNTS.find((a) => a.username === username && a.password === password);
  if (!match) return null;
  return {
    token: `${DEMO_TOKEN_PREFIX}${match.username}`,
    user: {
      id: match.id,
      username: match.username,
      role: match.role,
      displayName: match.displayName,
    },
  };
}

export { demoOwnerDashboard, demoShiftView } from "./demo-store";
