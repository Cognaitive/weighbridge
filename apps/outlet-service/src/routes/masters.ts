import { eq, like } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { db, schema } from "../db/index.js";
import { authenticate } from "../plugins/auth.js";

export async function mastersRoutes(app: FastifyInstance) {
  app.get("/masters/products", { onRequest: [authenticate] }, async (_request, reply) => {
    const rows = db.select().from(schema.products).where(eq(schema.products.active, true)).all();
    return reply.send({ products: rows });
  });

  app.get<{ Querystring: { q?: string } }>(
    "/masters/vehicles",
    { onRequest: [authenticate] },
    async (request, reply) => {
      const q = (request.query.q ?? "").trim().toUpperCase();
      let rows = db.select().from(schema.vehicles).all();
      if (q.length > 0) {
        rows = db
          .select()
          .from(schema.vehicles)
          .where(like(schema.vehicles.vehicleNo, `${q}%`))
          .all();
      }
      return reply.send({ vehicles: rows });
    },
  );
}