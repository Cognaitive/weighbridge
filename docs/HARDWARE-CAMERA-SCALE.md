# Camera + weighbridge (bridge PC)

Daily operation is **local**: the **outlet-service** on the bridge PC talks to hardware; the cabin tablet only uses HTTP/WebSocket to that PC (no internet required).

## Data flow

```
┌─────────────┐     LAN      ┌─────────────────────────────────────┐
│ Cabin tablet│ ──────────► │ outlet-service (bridge PC)           │
│ /cabin      │   WS weight │  ├ serial port → weighbridge indicator│
└─────────────┘   REST plate│  ├ HTTP → IP camera snapshot         │
                            │  └ HTTP → local ANPR (optional)      │
                            │     SQLite + slip files on disk       │
                            └─────────────────────────────────────┘
```

| Input | How it connects | Env (in `apps/outlet-service/.env`) |
|--------|------------------|-------------------------------------|
| **Weight** | RS-232/USB serial from indicator, or mock for testing | `USE_MOCK_SCALE`, `SCALE_PORT`, `SCALE_BAUD` |
| **Jumbo LED** (optional) | Second serial (stub logs today) | `JUMBO_PORT` |
| **Camera image** | HTTP JPEG URL from IP camera/NVR | `CAMERA_SNAPSHOT_URL`, `CAMERA_SNAPSHOT_AUTH` |
| **Plate number** | Local ANPR service POST JPEG → JSON plate, or mock | `USE_MOCK_ANPR`, `ANPR_URL`, `MOCK_ANPR_PLATE` |

Cabin: **Connect live** → stable readings → **Read plate from camera** (or auto when stable) → **edit vehicle field if wrong** → **Save first weight**.

## Weight setup (production)

1. Copy `.env.example` to `.env`.
2. Set `USE_MOCK_SCALE=false`
3. Set `SCALE_PORT=COM3` (Device Manager on Windows; match baud in indicator manual, usually 9600).
4. Restart outlet-service.
5. Cabin header shows `serial` and live kg on `/weight/live` WebSocket.

Indicator must send lines containing a number (parser extracts digits). Adjust parser in `hardware/scale-service.ts` if your model uses a fixed format.

## Camera + ANPR setup

1. **Snapshot URL** — point at your camera’s still-image HTTP endpoint (vendor-specific). Examples:
   - Hikvision ISAPI picture URL on the channel facing the bridge
   - Dahua snapshot HTTP
   - Small local service that grabs RTSP frame and exposes `GET /snapshot.jpg`

2. **ANPR** — either:
   - **Mock** (dev): `USE_MOCK_ANPR=true` — rotates demo plates; optional `MOCK_ANPR_PLATE=DL01AB1234`
   - **Local engine** on the bridge PC or LAN: `ANPR_URL=http://127.0.0.1:8090/plate`  
     Contract: `POST` body = raw JPEG, response `{ "plate": "DL01AB1234", "confidence": 0.92 }`

3. Snapshots are stored under `SNAPSHOT_DIR` (default `./data/snapshots`) for audit; linking 2–3 shots per ticket is planned in P6.

## Operator rules

- Camera **suggests** the vehicle number; the **input always stays editable**.
- If ANPR fails, image may still save — operator types the plate manually.
- Weight still requires **8 stable readings** (within 10 kg, same as DharamKanta); camera does not replace the scale.

## APIs (authenticated)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/weight/status` | Scale mock/serial config |
| WS | `/weight/live` | Live kg + stable flag |
| GET | `/cameras/status` | Camera/ANPR config |
| POST | `/cameras/read-plate` | Capture + ANPR → `{ plate, confidence, snapshotFile }` |
| GET | `/cameras/snapshot/latest` | Last JPEG |