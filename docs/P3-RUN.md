# P3 — controls & scale

## New behaviour

| BRD | API / UI |
|-----|----------|
| Pending vehicle | Block second IN; `GET /tickets/pending` |
| Manager restart first weight | `POST /vehicles/:vehicleNo/restart-first` (manager/owner) |
| Cancel + reason | `POST /tickets/:id/cancel` — status **C**, no reprint |
| Reprint DUPLICATE | `POST /tickets/:id/reprint` (manager/owner) |
| Live scale | WebSocket `/weight/live` — **mock** or **serial** |
| Jumbo | Logs when `JUMBO_PORT` set (driver in P3+) |

## Owner visibility

Log in at http://localhost:3100/portal as **owner** / **owner123**.  
`GET /dashboard/owner?period=today|yesterday|last3|last7|last30` — summary + tickets for that window (SQLite history).

## Cancel reason tip (operators)

In **cabin**, use the **reason dropdown** (GST01–GST03, MGR01). Codes map to labels in the owner portal (e.g. **GST03** → “Weighing error”). Free text is stored as-is and is harder for owners to read.

## Test in browser

http://localhost:3100/cabin — section **P3**

1. Create IN ticket → try second IN → blocked  
2. Log in as **manager** / **manager123** → **Restart first weight**  
3. Complete OUT ticket → **Reprint DUPLICATE**  
4. **Cancel** an open ticket → slip preview fails  

## Real weighbridge connection

In `apps/outlet-service/.env`:

```env
USE_MOCK_SCALE=false
SCALE_PORT=COM3
SCALE_BAUD=9600
JUMBO_PORT=COM4
```

Restart `pnpm dev`. Check `GET /weight/status` — `source: serial` when data arrives.

## Automated gate

```powershell
powershell -File scripts\verify-p3.ps1
```