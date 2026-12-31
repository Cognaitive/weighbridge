# Technology stack

Approved direction: **Flutter at the outlet**, **React at the centre**, **one modular service on the bridge PC**. Client SRD may add fields or integrations; this stack stays stable.

## Summary table

| Area | Technology | Purpose |
|------|------------|---------|
| Cabin UI | **Flutter 3.x** (Dart) | Operator/manager screens on tablet; offline-first UI; calls LAN API only |
| Cabin local cache | **Drift** (SQLite) | Cache masters and last slips when bridge is unreachable for seconds; not source of truth |
| Owner UI | **React 18** + **TypeScript** | Dashboards, reports, master data edits in browser |
| Owner build | **Vite** | Fast dev server and production bundle for portal |
| Owner UI kit | **Tailwind CSS** + **shadcn/ui** (or MUI if team prefers) | Consistent forms, tables, auth layouts |
| Owner data | **TanStack Query** | Server state, caching, refetch after sync |
| Outlet API | **Node.js 22** + **Fastify** + **TypeScript** | REST + WebSocket for live weight; composes modules |
| Core domain | **`packages/domain-ticket`** (TS) | IN/OUT/C, gross/tare/net, serial prefix, rule engine |
| Outlet DB | **SQLite** (dev) → **PostgreSQL** optional on bridge | All slips written locally first |
| Centre DB | **PostgreSQL 16** | Aggregated slips, masters, users |
| ORM | **Drizzle** | Schema migrations for outlet and centre |
| Auth | **JWT** (short-lived access + refresh on portal); outlet LAN trust + login | Role: operator, manager, owner |
| Real-time weight | **WebSocket** on outlet-service | Flutter subscribes; scale read only in service |
| Hardware | **Node serialport** + adapter interfaces | Scale, jumbo; printer via OS driver or ESC/POS lib |
| Sync | **Background worker** in `outlet-service` or `apps/sync-worker` | Push tickets up, pull masters down; idempotent batches |
| API contract | **OpenAPI 3.1** in `packages/contracts` | Single source; generate Dart + TS clients later |
| Monorepo | **pnpm workspaces** | Share types and scripts |
| Lint / format | **ESLint**, **Prettier**, **dart analyze** | Same standards across apps |
| CI (later) | **GitHub Actions** or client CI | Build apps + run domain unit tests |
| AI-assisted dev | Cursor / Copilot | UI boilerplate from OpenAPI; rules stay in domain-ticket |

## What deliberately does *not* live in Flutter or React

| Concern | Lives in |
|---------|----------|
| Gross / tare / net, stability, cancel, reprint | `domain-ticket` |
| Serial number + outlet prefix | `domain-ticket` |
| Scale, printer, jumbo | `outlet-service` hardware adapters |
| Drawer, safe, payment totals | `module-payments` (plugs into service) |
| Slip sync | `module-sync` |

## Environment targets

| Target | OS | Notes |
|--------|-----|--------|
| Bridge PC | Windows 10/11 (existing cabin PC) | Service runs as Windows Service or tray app later |
| Tablet | Android or Windows | Flutter builds for both |
| Centre | Any modern browser | Portal hosted HTTPS |
| Centre server | Linux VM or client cloud | Postgres + API + static portal |

## Optional later (feature flags)

| Feature | Technology |
|---------|------------|
| UPI record | Extra fields in payments module |
| UPI live gateway | Razorpay / PayU SDK in service |
| WhatsApp | Meta Cloud API from centre after sync |
| Cameras | ONVIF snapshot or vendor SDK in adapter |
| RFID | USB/serial adapter module |

Client changes map to **config + UI fields**, not a new stack.