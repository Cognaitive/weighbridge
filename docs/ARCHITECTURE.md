# Architecture (high level)

```
┌─────────────────┐     LAN REST/WS      ┌──────────────────────────────┐
│  Flutter cabin  │ ───────────────────► │  outlet-service (bridge PC)   │
│  (tablet)       │                      │  ├ domain-ticket (core)      │
└─────────────────┘                      │  ├ module-payments           │
                                         │  ├ module-sync               │
                                         │  └ hardware adapters         │
                                         │       scale │ jumbo │ print    │
                                         └──────────────┬───────────────┘
                                                        │ sync (internet)
                                                        ▼
┌─────────────────┐     HTTPS            ┌──────────────────────────────┐
│  React portal   │ ◄──────────────────► │  centre API + PostgreSQL      │
└─────────────────┘                      └──────────────────────────────┘
```

## Modular packages (outlet-service startup)

| Package | Always on | Responsibility |
|---------|-----------|----------------|
| `domain-ticket` | Yes | Ticket lifecycle, rules |
| `module-payments` | Config | Money + shift |
| `module-sync` | Config | Outlet ↔ centre |
| `module-messages` | Config | Notifications |
| `module-cameras` | Config | Snapshots |

## Data rule

**Write slip on bridge first.** Portal never creates a ticket that did not originate at the outlet.