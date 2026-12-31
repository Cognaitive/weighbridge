# Vite blocked on Windows (“Application Control policy”)

## What you see

```
Error: An Application Control policy has blocked this file.
...\rollup.win32-x64-msvc.node
```

This is **not** a bug in the weighbridge React app. **Windows Smart App Control** (SAC) is blocking Rollup’s **native** `.node` DLL. Vite 6 uses Rollup, which loads that file on startup.

Outlet-service (`tsx` / esbuild) and the **browser portals** on :3100 (`/portal`, `/cabin`) do **not** need Vite.

## Why your other React projects still run

SAC only blocks some **native** binaries, depending on reputation and how the app was first run. Common reasons other repos work and this one did not:

| Other project | This monorepo (before fix) |
|---------------|----------------------------|
| **Create React App** / webpack dev server (no Rollup native) | **Vite 6** → Rollup 4.x native addon |
| Installed and run **months ago** (binary already “known” on your PC) | Fresh `pnpm install` of `@rollup/rollup-win32-x64-msvc@4.71.1` |
| **Next.js** / different toolchain (SWC, other `.node` files) | Different file hash / path |
| SAC was **Off** or in **evaluation** when you first ran them | SAC is **On** now (`SmartAppControlState: On`) |

**Folder does not matter** — both `Desktop\weighbridge` and `Downloads\weighbridge` hit the same block for the same Rollup DLL.

Check SAC: **Settings → Privacy & security → Windows Security → App & browser control → Smart App Control**.

## Fix in this repo (recommended)

Root `package.json` uses a **pnpm override** so Rollup is the pure-JS/WASM build (no blocked `.node`):

```json
"pnpm": {
  "overrides": {
    "rollup": "npm:@rollup/wasm-node@4.71.1"
  }
}
```

Then:

```powershell
cd C:\Users\KRITI\Desktop\weighbridge
pnpm install
pnpm --filter portal-react dev
```

Dev server: http://localhost:5173 — slightly slower bundling than native Rollup, fine for development.

Portal dev uses `wb_portal_token` so it does not share cabin’s `wb_token` in the same browser.

## Other options (your choice)

1. Turn **Smart App Control Off** (Windows may require reinstall to turn it back on).
2. Keep SAC on and **only** use http://localhost:3100/portal for the owner UI (same APIs as React).
3. Build on CI or another PC without SAC and serve static files from outlet-service in production.