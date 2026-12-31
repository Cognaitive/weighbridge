# P1 — run locally

## 1. Install dependencies

From repo root (`Desktop\weighbridge`):

```powershell
corepack enable
pnpm install
pnpm --filter @weighbridge/domain-ticket build
```

## 2. Outlet service (bridge PC)

```powershell
cd apps\outlet-service
pnpm dev
```

- Health: http://localhost:3100/health  
- DB file: `apps\outlet-service\data\outlet.db`  
- Seed users (first start auto-seeds):

| User | Password | Role |
|------|----------|------|
| operator | operator123 | operator |
| manager | manager123 | manager |
| owner | owner123 | owner |

## 3. Owner portal

New terminal:

```powershell
cd apps\portal-react
pnpm dev
```

Open http://localhost:5173 — sign in as `owner` / `owner123`.

## 4. Flutter cabin

Install [Flutter SDK](https://docs.flutter.dev/get-started/install/windows) if needed, then:

```powershell
cd apps\flutter-outlet
flutter create . --project-name flutter_outlet
flutter pub get
```

**Android emulator:** API URL default `http://10.0.2.2:3100` (host machine).

**Physical tablet:** run service on bridge PC with `HOST=0.0.0.0`, then:

```powershell
flutter run --dart-define=API_BASE_URL=http://BRIDGE_PC_IP:3100
```

## P1 gate checklist

- [ ] `GET /health` returns ok  
- [ ] Login works for operator, manager, owner  
- [ ] `GET /masters/products` returns SCRAP, LOHA, PARCHUN with JWT  
- [ ] Portal login shows product list  
- [ ] Flutter login shows product list  