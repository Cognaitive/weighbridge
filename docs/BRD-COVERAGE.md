# BRD coverage map

Source: **Smart Weighbridge (Dharam Kanta) — Offline-First Automation System** (client BRD).  
Approved delivery: **Scenario 2 — React owner portal + Flutter outlet + local bridge service** (matches BRD §4–5 hybrid row).

This file is the contract between the BRD and our build. Every row must land in a **module** and a **phase** before go-live sign-off.

**Legend:** ✅ Done · 🟡 In progress · ⬜ Planned · 🔶 Phase 2+ / optional flag

---

## 1. Business objectives (BRD §1)

| BRD ask | How we meet it | Phase | Status |
|---------|----------------|-------|--------|
| Replace legacy across Delhi, Bhiwadi, Ram Kanta, future sites | Multi-outlet sync + prefixed serials + per-outlet config | P5 rollout | ⬜ |
| 300+ vehicles / 600+ weighings per day, 8–15 s slip | Keyboard-first Flutter UI; rules in service not UI; local DB &lt;200 ms write | P2–P3 | ⬜ |
| 100% local without internet for core weigh + print + cash | SQLite on bridge PC; sync async | P2–P4 | 🟡 P1 DB/auth only |
| Fraud control (RFID, cameras, roles) | Hardware adapters + RBAC + audit | P3, P6, later RFID | ⬜ |
| Owner dashboards, drawer vs safe, GST B2B | React portal + payments/shift modules | P4–P5 | ⬜ |

---

## 2.1 Weighing operations & slip controls (BRD §2.1)

| ID | BRD requirement | Module | Phase | Status |
|----|-----------------|--------|-------|--------|
| W-01 | 1st & 2nd weight; live indicator | `domain-ticket`, scale adapter, Flutter weigh | P2 | ⬜ |
| W-02 | Print heavier as Gross, lighter as Tare; auto Net | `domain-ticket` rule R-01 | P2 | ⬜ |
| W-03 | Stability lock ±10 kg over 3–5 s (configurable) | `domain-ticket` + WebSocket weight | P2–P3 | ⬜ |
| W-04 | No manual **loaded** gross; tare only “As per driver/party” on slip | `domain-ticket` R-05 + print template | P2 | ⬜ |
| W-05 | Multi-stop trips within 24–48 h window | `domain-ticket` + config `multiWtMaxDays` | P3 | ⬜ |
| W-06 | Pending queue; vehicles returning days later for 2nd weight | Cabin `/tickets/pending` + block 2nd IN | P3 | ✅ API + cabin |
| W-07 | Reprint: manager password + **DUPLICATE** on slip | `domain-ticket` + `POST /tickets/:id/reprint` | P3 | ✅ manager role |
| W-08 | Cancel: GST reason code, amount 0, no reprint | `POST /tickets/:id/cancel` + reasons master | P3 | ✅ |
| W-09 | Keyboard shortcuts F2, F3, Enter, Down | Flutter focus / shortcuts | P2–P3 | ⬜ |

---

## 2.2 Hardware integration (BRD §2.2)

| ID | BRD requirement | Module | Phase | Status |
|----|-----------------|--------|-------|--------|
| H-01 | RS-232/LAN/USB scale stream | `hardware/scale-service.ts` + WS | P3 | 🟡 mock default; serial via `.env` |
| H-02 | Jumbo LED real-time weight | `hardware/scale-service.ts` jumbo log | P3 | 🟡 stub |
| H-03 | Dot-matrix / slip printer | `adapters_print` | P2 | ⬜ |
| H-04 | FASTag/RFID auto vehicle + haulier | `module_rfid` + centre registry sync | Post–P6 / flag | 🔶 |
| H-05 | RFID manual override audit | `module_rfid` audit table | Post–P6 | 🔶 |
| H-06 | 2–3 IP camera snapshots at weight lock | `module_cameras` | P6 | ⬜ |
| H-07 | Customer screen (vehicle, material, weight only) | React or Flutter second display | Post–P6 | 🔶 |

**Architecture alignment (BRD §3):** Flutter does **not** open RS-232; **outlet-service** on bridge PC is the local edge bridge (same role as BRD “background agent” / Pi hub, on Windows first).

---

## 2.3 Billing, GST, cash & communications (BRD §2.3)

| ID | BRD requirement | Module | Phase | Status |
|----|-----------------|--------|-------|--------|
| B-01 | Walk-in cash | `module_payments` | P4 | ⬜ |
| B-02 | UPI + post-slip cash→UPI / card transfer | `module_payments` | P6 | ⬜ |
| B-03 | B2B monthly credit (weighing certificates in month) | `module_payments` + portal | P4–P5 | ⬜ |
| B-04 | Month-end consolidated GST tax invoice | `module_invoicing` (portal job) | Post–P6 | 🔶 |
| B-05 | Prepaid / credit cards (dual mode) | `module_payments` | P4 | ⬜ |
| B-06 | Regular GST 18% inc/exc per outlet | `module_tax` + outlet config | P5 | ⬜ |
| B-07 | Composition scheme per outlet | `module_tax` | Post–P6 | 🔶 |
| B-08 | FY serial reset 1 April + cross-year 2nd weight | `module_serial` | Post–P6 | 🔶 |
| B-09 | Discounts flat / % | `module_payments` | Client confirm | 🔶 |
| B-10 | Broker/supervisor commission + payout voucher | `module_commission` | Client confirm | 🔶 |
| B-11 | Drawer: opening, sales, recharges, expenses | `module_shift` | P4 | ⬜ |
| B-12 | Safe (Almirah): manager transfer; hidden from operator | `module_shift` | P4 | ⬜ |
| B-13 | Shift-end cash declaration | `module_shift` | P4 | ⬜ |
| B-14 | WhatsApp/SMS slip + walk-in quick-dial | `module_messages` | P6 | ⬜ |
| B-15 | Midnight owner summary | `module_messages` (centre cron) | P6 | ⬜ |
| B-16 | Monthly ledger / invoice email one-click | React portal | Post–P6 | 🔶 |

---

## 3. Offline-first architecture (BRD §3 — golden rule)

| BRD rule | Implementation | Phase | Status |
|----------|----------------|-------|--------|
| Local write &lt;200 ms | SQLite on bridge; ticket API synchronous persist | P2 | ⬜ |
| Sync every 3–15 min when online | `module_sync` worker + centre ingest | P5 | ⬜ |
| Outlet-prefixed serials (DL-, BH-) | `domain-ticket` + `OUTLET_CODE` | P2 | 🟡 config in P1 |
| Hardware on LAN, no cloud | outlet-service adapters | P2–P3 | ⬜ |
| RFID/credit limits pull from cloud | Centre → outlet master sync | P5 | ⬜ |
| UPS / power | Ops / hardware (Pi later per BRD §6) | Deploy | ⬜ |

---

## 4. Scenario 2 — what we committed (BRD §4 col 2)

| BRD expectation | Our choice |
|-----------------|------------|
| React for owner dashboard, B2B, reporting | `apps/portal-react` |
| Flutter on tablet for outlet | `apps/flutter-outlet` |
| Flutter local DB for offline slips | Drift/SQLite cache **P2+** (slips authoritative on bridge service first; Flutter queues UI state) |
| LAN hardware bridge | `apps/outlet-service` on bridge PC |
| Two codebases | Yes — shared **OpenAPI** + rules only in `domain-ticket` |

**Note:** BRD §6 recommends Pi + React long-term; we can move the **same** `outlet-service` onto Pi later without rewriting Flutter/React.

---

## 5. Phase gate ↔ BRD (minimum for pilot go-live)

| Phase | BRD areas covered |
|-------|-------------------|
| **P1** ✅ | Roles (RBAC foundation), local DB, API contract, multi-app split (Scenario 2) |
| **P2** | W-01–W-04, H-03, local write, serial prefix, H-01 start |
| **P3** | W-05–W-09, H-01–H-02, fraud slip controls |
| **P4** | B-01, B-03, B-05, B-11–B-13 |
| **P5** | Owner visibility, sync, multi-outlet, B-06 partial |
| **P6** | B-02, B-14–B-15, H-06, pilot volume test |
| **After P6** | H-04–H-05, B-04, B-07–B-10, B-16, H-07, April serial reset |

---

## 6. P1 vs BRD (honest status)

| BRD need | P1 delivery |
|----------|-------------|
| Operator / manager / owner roles | ✅ JWT roles seeded |
| Local database on site | ✅ SQLite |
| Product / vehicle lookup | ✅ Masters API |
| Weighing / print / cash | ⬜ P2–P4 |
| Owner dashboard | 🟡 Portal login + sample products (full reports P5) |

---

## 7. Change control

When the client sends updated requirements:

1. Add or edit a row in this document (new ID).  
2. Map to module + phase.  
3. Update `docs/IMPLEMENTATION-PLAN.md` only if phase order changes.  
4. Do **not** implement weighing rules in Flutter/React — only in `domain-ticket` / modules.

*BRD extract used for traceability only; client PDF/DOCX remains the signed source.*