import type { FastifyInstance } from "fastify";
import {
  getLiveWeight,
  scaleStatus,
  setMockBase,
  startScaleService,
} from "../hardware/scale-service.js";

export async function weightRoutes(app: FastifyInstance) {
  startScaleService();

  app.get("/weight/status", async () => scaleStatus());

  app.get("/weight/mock-config", async (request) => {
    const q = request.query as { base?: string };
    if (q.base) {
      const n = Number(q.base);
      if (Number.isFinite(n) && n > 0) setMockBase(Math.round(n));
    }
    return scaleStatus();
  });

  app.get("/weight/live", { websocket: true }, (socket) => {
    const timer = setInterval(() => {
      const live = getLiveWeight();
      socket.send(JSON.stringify(live));
    }, 500);
    socket.on("close", () => clearInterval(timer));
  });
}