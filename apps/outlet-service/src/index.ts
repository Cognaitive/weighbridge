import "dotenv/config";
import "./types/jwt.js";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import Fastify from "fastify";
import { DOMAIN_TICKET_VERSION } from "@weighbridge/domain-ticket";
import { ensureP3Schema } from "./db/migrate-p3.js";
import { ensureP4Schema } from "./db/migrate-p4.js";
import { ensureSchema } from "./db/migrate.js";
import { seedIfEmpty } from "./db/seed-runtime.js";
import { authenticate } from "./plugins/auth.js";
import { authRoutes } from "./routes/auth.js";
import websocket from "@fastify/websocket";
import { mastersRoutes } from "./routes/masters.js";
import { cabinUiRoutes } from "./routes/cabin-ui.js";
import { portalUiRoutes } from "./routes/portal-ui.js";
import { testUiRoutes } from "./routes/test-ui.js";
import { ticketRoutes } from "./routes/tickets.js";
import { weightRoutes } from "./routes/weight.js";
import { cameraRoutes } from "./routes/camera.js";
import { shiftRoutes } from "./routes/shifts.js";
import { runRetentionPurge } from "./services/retention.js";

const port = Number(process.env.PORT ?? 3100);
const host = process.env.HOST ?? "0.0.0.0";
const jwtSecret = process.env.JWT_SECRET ?? "dev-only-change-me";

ensureSchema();
ensureP3Schema();
ensureP4Schema();
seedIfEmpty();

const purged = await runRetentionPurge();
if (purged > 0) {
  console.log(`[retention] removed ${purged} ticket(s) from day 16-end of closed month(s)`);
}
setInterval(() => {
  void runRetentionPurge().then((n) => {
    if (n > 0) console.log(`[retention] removed ${n} ticket(s)`);
  });
}, 24 * 60 * 60 * 1000);

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });
await app.register(websocket);

await app.register(jwt, { secret: jwtSecret });
app.decorate("authenticate", authenticate);

app.get("/health", async () => ({
  ok: true,
  outletCode: process.env.OUTLET_CODE ?? "DL",
  domainTicket: DOMAIN_TICKET_VERSION,
}));

await app.register(authRoutes);
await app.register(mastersRoutes);
await app.register(ticketRoutes);
await app.register(weightRoutes);
await app.register(cameraRoutes);
await app.register(shiftRoutes);
await app.register(cabinUiRoutes);
await app.register(portalUiRoutes);
await app.register(testUiRoutes);

try {
  await app.listen({ port, host });
  app.log.info(`Outlet service listening on http://${host}:${port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}