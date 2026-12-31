# P2 — weigh & slip (test)

## Restart service

```powershell
cd C:\Users\KRITI\Desktop\weighbridge\apps\outlet-service
pnpm dev
```

Open **http://localhost:3100/test**

## Quick test flow

1. **Login** as `operator` / `operator123`
2. **Connect WebSocket** — weight mock stabilises after ~4 seconds
3. **Capture reading** five times (same stable value is fine)
4. **Save first weight** — note ticket `id` and serial `DL-00001`
5. Connect WS again, capture 8 readings with a **different** weight (e.g. lower empty weight)
6. **Save second weight** — gross/tare/net calculated
7. **View slip** — paper text; **Mark printed**

## API (same as Flutter will use)

| Method | Path |
|--------|------|
| GET | `/vehicles/:vehicleNo/context` |
| POST | `/tickets/first` `{ vehicleNo, productId, weightKg, readings[] }` |
| POST | `/tickets/:id/second` `{ weightKg, readings[], driverStatedTare? }` |
| GET | `/tickets/:id/slip` |
| WS | `/weight/live` → `{ kg, stable }` |

## P2 gate

- [ ] First weight creates IN + serial after restart still in DB
- [ ] Second weight: gross = max, tare = min, net correct
- [ ] Block second IN while pending exists
- [ ] Slip prints gross/tare/net text

Domain rules unit tests:

```powershell
cd packages\domain-ticket
pnpm test
```