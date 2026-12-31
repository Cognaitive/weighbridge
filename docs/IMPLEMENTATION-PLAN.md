# Implementation plan

**Duration:** 16 weeks (4 months) · **Team:** 2 engineers · **Pilot:** one outlet, then rollout per site.

Rule: **finish the “Phase complete when” row before starting the next phase.**

---

## Phase overview

| Phase | Weeks | Focus | Complete when |
|-------|-------|--------|----------------|
| P1 Foundation | 1–2 | Repo, auth, masters, bridge install | Roles login; DB on bridge PC; tablet hits API |
| P2 Slip | 3–5 | IN/OUT, print, offline save | Paper slip after restart; no internet |
| P3 Controls | 6–7 | Pending, cancel, reprint, scale + jumbo | 20-vehicle script on live hardware |
| P4 Money | 8–10 | Payments, shift, drawer, safe | Shift close; operator cannot see safe |
| P5 Centre | 11–13 | Sync + React portal + 2nd prefix | Offline slips in portal; rate sync down |
| P6 Go-live | 14–16 | UPI record, messages, cameras, pilot day | Supervisor sign-off |

---

## P1 — Foundation (weeks 1–2)

| # | Task | Owner | Output |
|---|------|--------|--------|
| 1.1 | pnpm monorepo, `apps/outlet-service`, `apps/portal-react`, `apps/flutter-outlet` skeleton | B | `pnpm install` works |
| 1.2 | `packages/contracts` OpenAPI stub (auth, health, ticket placeholder) | B | Spec v0.1 committed |
| 1.3 | SQLite + Drizzle schema: users, products, vehicles (minimal) | B | Migrations run |
| 1.4 | Fastify: login, JWT, role guard | B | Postman/curl login |
| 1.5 | Flutter: login, home shell, API client from base URL config | A | Tablet login |
| 1.6 | React: login shell, protected routes | B | Browser login |
| 1.7 | Install service on pilot bridge PC; tablet on same LAN | A+B | HTTPS or HTTP LAN documented |

**Gate P1:** Operator and manager accounts work; product lookup returns data.

---

## P2 — Slip (weeks 3–5)

| # | Task | Owner | Output |
|---|------|--------|--------|
| 2.1 | `domain-ticket`: create IN, complete OUT, gross/tare/net | B | Unit tests green |
| 2.2 | Outlet serial with prefix (e.g. DL-) | B | Incrementing serial |
| 2.3 | WebSocket mock weight → stability filter | B | Reject unstable |
| 2.4 | Flutter: vehicle entry, first/second weight screens | A | E2E against API |
| 2.5 | Print adapter (first: PDF or test printer) | B | Slip content |
| 2.6 | Flutter: print trigger + slip preview | A | Print matches DB |

**Gate P2:** G1 — IN → restart PC → OUT → print, network unplugged.

---

## P3 — Controls (weeks 6–7)

| # | Task | Owner | Output |
|---|------|--------|--------|
| 3.1 | Pending vehicle block + manager override | B | Audit log |
| 3.2 | Cancel (status C), reprint + DUPLICATE | B | Rules enforced |
| 3.3 | Real scale + jumbo adapters | B | Live weight |
| 3.4 | Flutter: pending, cancel, reprint flows | A | UI wired |

**Gate P3:** G2 — 20 vehicles, cancel, reprint, pending, power cut.

---

## P4 — Money (weeks 8–10)

| # | Task | Owner | Output |
|---|------|--------|--------|
| 4.1 | `module-payments` plug-in | B | Cash/card/credit/B2B |
| 4.2 | Shift open/close, drawer, safe transfer | B | Operator vs manager |
| 4.3 | Flutter payment + shift screens | A | Drawer totals |

**Gate P4:** G3 — shift with mixed payments and declared cash.

---

## P5 — Centre (weeks 11–13)

| # | Task | Owner | Output |
|---|------|--------|--------|
| 5.1 | Centre Postgres + ingest API | B | Duplicate-safe |
| 5.2 | Sync push/pull worker | B | Cursor per outlet |
| 5.3 | React: slips list, daily reports, master edit | B | Owner views |
| 5.4 | Second outlet prefix test | A+B | No serial clash |

**Gate P5:** G4 — 2h offline, then portal matches.

---

## P6 — Go-live (weeks 14–16)

| # | Task | Owner | Output |
|---|------|--------|--------|
| 6.1 | UPI recorded payment | B | Drawer fix on change |
| 6.2 | WhatsApp/email from centre queue | B | Retry |
| 6.3 | Two camera snapshots on ticket | B | Non-blocking |
| 6.4 | Pilot day with operator | A+B | Fix list closed |

**Gate P6:** G5 — full production day signed.

---

## Weekly rhythm

1. **Monday** — pick tasks from active phase table.  
2. **Tue–Thu** — B merges API before A depends on it.  
3. **Friday** — run gate script on pilot hardware; update checklist.

---

## Rollout (after pilot)

| Step | Work | Time |
|------|------|------|
| Config | Prefix, feature flags, printer driver | 0.5 d |
| Install | Service + Flutter APK | 0.5 d |
| Test | G1 + G2 on site | 1 d |
| Train + sign-off | Operator | 0.5 d |

---

## Design phase (next, before heavy P2 UI)

| Deliverable | Location | Content |
|-------------|----------|---------|
| Cabin screen list | `designs/flutter-screens.md` | Login, weigh, pending, pay, shift |
| Portal screen list | `designs/portal-screens.md` | Dashboard, slips, masters, reports |
| Slip wireframe | `designs/slip-print.md` | Fields aligned with legacy slip |
| API ↔ screen map | `designs/api-screen-map.md` | Which endpoint each screen uses |

Client instructions later = update OpenAPI + designs, not move rules to Flutter/React.