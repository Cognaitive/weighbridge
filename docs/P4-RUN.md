# P4 — Money (shift, drawer, payments)

**Gate G3:** Open shift → mixed payments → safe transfer (manager) → close with declared cash. Operator **cannot** see safe or transfer.

## What's included

| Item | Location |
|------|----------|
| `packages/module-payments` | Pure math: suggest amount, drawer cash balance |
| Shifts / drawer / safe | SQLite `shifts`, `drawer_entries`, `safe_transfers` |
| Ticket payment | `POST /tickets/:id/payment` — cash, card, credit, b2b |
| Cabin UI | Step **4 Payment & shift** on `/cabin` |
| Config | `RATE_PAISE_PER_TON` in `.env` (paise per ton for suggested cash) |

**Not in P4:** Live UPI gateway (P6), GST invoice job.

**Owner portal:** React dashboard includes **Shift & drawer** panel (open/close, safe, recharge, entry list).

**Flutter:** `WeighScreen` steps 1–4 match web cabin (weigh → payment → shift; manager sees safe).

## Env

```env
RATE_PAISE_PER_TON=50000
```

`50000` paise = **Rs 500 per ton** of net weight for suggested walk-in cash.

## API quick reference

| Method | Path | Who |
|--------|------|-----|
| POST | `/shifts/open` | operator, manager, owner |
| GET | `/shifts/current` | all (operator: no `safe` block) |
| POST | `/tickets/:id/payment` | operator+ |
| POST | `/shifts/expense` | operator+ |
| POST | `/shifts/transfer-safe` | manager, owner |
| POST | `/shifts/close` | manager, owner |
| POST | `/shifts/recharge` | manager, owner |

## Cabin flow

1. **Open shift** (opening float Rs).
2. Weigh IN / OUT as before.
3. **Record payment** (method + Rs) → saves slip file.
4. Manager: **transfer to safe**, **close shift** with declared cash.

## Verify

```powershell
cd C:\Users\KRITI\Desktop\weighbridge
pnpm --filter @weighbridge/module-payments test
pnpm --filter outlet-service dev   # :3100
powershell -File scripts\verify-p4.ps1
```

Full stack: `scripts\verify-p1-p3.ps1` then `verify-p4.ps1`.