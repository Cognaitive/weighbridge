# P1 & P2 sign-off checklist

Plan weeks ≠ coding time. Close a phase only when **every** row below is ticked.

## P1 foundation

| # | Gate | How to verify |
|---|------|----------------|
| P1.1 | Monorepo installs | `pnpm install` at repo root |
| P1.2 | Outlet API on bridge PC | `pnpm dev` in `apps/outlet-service`, `HOST=0.0.0.0` |
| P1.3 | Operator / manager / owner login | `scripts/verify-p1-p2.ps1` or `/cabin` |
| P1.4 | Products load after login | Cabin or portal shows SCRAP, LOHA, PARCHUN |
| P1.5 | **Owner portal** | http://localhost:3100/portal (login `owner` / `owner123`). React sources in `apps/portal-react` when Vite is allowed. |
| P1.6 | **Cabin (Flutter or browser)** | **A)** http://localhost:3100/cabin on tablet **or** **B)** Flutter after SDK + `flutter create` + `flutter run` |
| P1.7 | Tablet reaches bridge LAN IP | e.g. http://192.168.x.x:3100/cabin |

## P2 slip (G1)

| # | Gate | How to verify |
|---|------|----------------|
| P2.1 | Domain rules | `pnpm --filter @weighbridge/domain-ticket test` |
| P2.2 | IN then OUT + serial | `/cabin` full flow |
| P2.3 | Gross/tare/net | Loaded 25000 → empty 8000 → net 17000 |
| P2.4 | Slip file on disk | `apps\outlet-service\data\slips\DL-xxxxx.txt` |
| P2.5 | **Restart** | Stop `pnpm dev`, start again — ticket still in DB; slip file still on disk |
| P2.6 | **Offline** | Disable Wi‑Fi — `/cabin` still saves ticket (LAN only; no cloud needed) |
| P2.7 | Pending block | Second IN for same vehicle while OUT not done → error |
| P2.8 | Automated script | `powershell -File scripts\verify-p1-p2.ps1` → PASS |

## URLs

| App | URL |
|-----|-----|
| Cabin (mobile web) | http://localhost:3100/cabin |
| Dev test | http://localhost:3100/test |
| Owner portal | http://localhost:3100/portal |
| React portal (optional) | http://localhost:5173 — needs App Control fix for Vite |
| API health | http://localhost:3100/health |

When all P1 + P2 rows are ticked, start **P3** — see [P3-SIGNOFF.md](P3-SIGNOFF.md) and [P3-RUN.md](P3-RUN.md).