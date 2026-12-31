import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import type { FastifyInstance } from "fastify";
import { authenticate } from "../plugins/auth.js";
import { cameraStatus, lastSnapshotPath, readPlateFromCamera } from "../hardware/camera-service.js";

export async function cameraRoutes(app: FastifyInstance) {
  app.get("/cameras/status", { onRequest: [authenticate] }, async () => cameraStatus());

  app.post("/cameras/read-plate", { onRequest: [authenticate] }, async (_request, reply) => {
    const result = await readPlateFromCamera();
    return reply.send(result);
  });

  app.get("/cameras/snapshot/latest", { onRequest: [authenticate] }, async (_request, reply) => {
    const filePath = lastSnapshotPath();
    if (!filePath) return reply.code(404).send({ error: "No snapshot yet" });
    try {
      await stat(filePath);
    } catch {
      return reply.code(404).send({ error: "Snapshot missing on disk" });
    }
    reply.type("image/jpeg");
    return reply.send(createReadStream(filePath));
  });
}