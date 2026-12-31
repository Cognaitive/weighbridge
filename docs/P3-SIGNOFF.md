# P3 sign-off checklist

**Verify:** `powershell -File scripts\verify-p3.ps1` (service on :3100)

| # | Gate | Status |
|---|------|--------|
| P3.1 | Block second IN while pending | verify script |
| P3.2 | `GET /tickets/pending` | Cabin **Load pending queue** |
| P3.3 | Cancel with reason → status C, no slip | verify script |
| P3.4 | Manager **restart first weight** | verify script (`manager` / `manager123`) |
| P3.5 | Reprint with **DUPLICATE** header | verify script |
| P3.6 | Live weight WS (`mock` or `serial`) | `/cabin` + `GET /weight/status` |
| P3.7 | Jumbo stub logs when `JUMBO_PORT` set | optional on site |
| P3.8 | Owner sees cancel / retest reason | `/portal` owner note · cabin uses reason **codes** |
| P3.9 | Full automated gate | `scripts\verify-p1-p3.ps1` |

**Not in P3 (later):** W-05 multi-stop window, F-key shortcuts, dot-matrix driver, cameras (P6).

When all rows pass, start **P4** (cash, shift, drawer).