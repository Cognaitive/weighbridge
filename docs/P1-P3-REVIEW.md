# P1–P3 review — status, gaps, improvements

**Verify everything:** `powershell -File scripts\verify-p1-p3.ps1` (service running on :3100).

---

## What is in good shape

| Area | You have |
|------|-----------|
| **P1** | Monorepo, SQLite, JWT roles, masters, cabin + portal on outlet-service, LAN `HOST=0.0.0.0` |
| **P2** | `domain-ticket` gross/tare/net, stability, serial prefix, IN/OUT APIs, slip files, WebSocket weight |
| **P3** | Pending block, cancel (C), manager restart first, DUPLICATE reprint, audit, scale mock/serial, owner **ownerSummary** |
| **Ops** | `verify-p1-p2.ps1`, `verify-p3.ps1`, `verify-p1-p3.ps1`, sign-off checklists |

---

## Gaps vs plan / BRD (honest)

| Item | Plan | Now | Suggested |
|------|------|-----|-----------|
| Flutter cabin | P1–P3 UI | Sources only; no SDK in CI | Pilot on **browser cabin**; Flutter when SDK on tablet |
| React portal dev | P1 | Was blocked by **Smart App Control** + Rollup `.node` — see [WINDOWS-SMART-APP-CONTROL.md](WINDOWS-SMART-APP-CONTROL.md) | `pnpm --filter portal-react dev` after wasm override, or **http://localhost:3100/portal** |
| G2 “20 vehicles” script | P3 gate | Single-vehicle API scripts | Add load script before pilot day (optional) |
| Keyboard F2/F3 | BRD W-09 | Not wired | P3+ or first pilot week on tablet keyboard |
| Dot-matrix printer | H-03 | Text files in `data/slips/` | P3+ ESC/POS or OS print bridge |
| Multi-stop 24–48 h (W-05) | P3 | Not implemented | P4 or post-pilot rules in `domain-ticket` |
| Cameras / RFID | P6+ | Not started | Per BRD |
| OpenAPI | Contract | Stub v0.2 | Extend paths when P4 payments land |

---

## Improvements made (this pass)

1. **Cancel reason dropdown** in cabin — GST/MGR **codes** so owner portal shows proper labels (not random free text).
2. **Normalize reason** to master code on save when the code matches.
3. **Cabin UX** — pending list (tap to select ticket), load vehicle context, manager-only actions, optional auto-capture when scale stable.
4. **Owner portal** — table with cancel / retest notes (previous change).
5. **`verify-p1-p3.ps1`** — domain tests + P1/P2/P3 + owner label check.

---

## Recommended next (priority)

1. **Pilot rehearsal** — one operator runs 10 real vehicles on cabin: IN → OUT → one cancel → one manager retest; owner checks portal.
2. **Site `.env`** — `USE_MOCK_SCALE=false`, `SCALE_PORT`, backup COM port documented on bridge PC.
3. **Training one-pager** — codes: GST01–03, MGR01; who can reprint (manager).
4. **P4** — payments, shift open/close, drawer vs safe (see `IMPLEMENTATION-PLAN.md`).

---

## Quick reference

| Role | Cabin | Portal |
|------|-------|--------|
| operator | `/cabin` | — |
| manager | `/cabin` (restart, reprint) | — |
| owner | — | `/portal` (reasons on C tickets) |

**Cancel tip:** Always pick a reason from the dropdown (e.g. **GST03 — Weighing error**). Owners read the label in the portal; ad-hoc text is shown as-is.