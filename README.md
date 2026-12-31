# Weighbridge (Dharam Kanta)

React owner portal + Flutter cabin app + modular outlet service.

**Start here**

| Document | Purpose |
|----------|---------|
| [docs/TECH-STACK.md](docs/TECH-STACK.md) | What technology we use and why |
| [docs/BRD-COVERAGE.md](docs/BRD-COVERAGE.md) | Client BRD → modules, phases, status |
| [docs/IMPLEMENTATION-PLAN.md](docs/IMPLEMENTATION-PLAN.md) | Phased build order and completion gates |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, data flow, module boundaries |

**Repo layout (scaffold)**

```
weighbridge/
  apps/
    flutter-outlet/     # Cabin operator UI (tablet)
    portal-react/       # Owner / HQ UI (browser)
    outlet-service/     # Ticket rules, API, hardware (bridge PC)
  packages/
    contracts/          # OpenAPI + shared types
    domain-ticket/      # Core ticket logic (used by outlet-service)
  docs/
  designs/              # Wireframes and UI notes (next step)
```

Execution follows P1–P6 in the implementation plan. Client-specific fields plug in later without moving weighing rules out of `outlet-service` / `domain-ticket`.

**P1/P2:** [docs/P1-P2-SIGNOFF.md](docs/P1-P2-SIGNOFF.md) · **P3:** [docs/P3-RUN.md](docs/P3-RUN.md) · **P4:** [docs/P4-RUN.md](docs/P4-RUN.md) · **Review:** [docs/P1-P3-REVIEW.md](docs/P1-P3-REVIEW.md)  
**Cabin:** http://localhost:3100/cabin · **Owner:** http://localhost:3100/portal · `scripts/verify-p1-p3.ps1`