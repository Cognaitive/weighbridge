import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { authenticate, requireRoles } from "../plugins/auth.js";
import * as tickets from "../services/tickets.js";
import * as payments from "../services/payments.js";
import { buildOwnerExportCsv, getRetentionStatus } from "../services/retention.js";

const weightBody = z.object({
  weightKg: z.number().positive(),
  readings: z.array(z.number()).min(1),
  driverStatedTare: z.boolean().optional(),
});

const firstBody = weightBody.extend({
  vehicleNo: z.string().min(1),
  productId: z.number().int().positive(),
});

export async function ticketRoutes(app: FastifyInstance) {
  app.get("/masters/cancel-reasons", { onRequest: [authenticate] }, async (_request, reply) => {
    return reply.send({ reasons: tickets.listCancelReasons() });
  });

  app.get("/tickets/pending", { onRequest: [authenticate] }, async (_request, reply) => {
    return reply.send({ tickets: tickets.listPendingTickets() });
  });

  app.get("/dashboard/owner", { onRequest: [authenticate] }, async (request, reply) => {
    if (request.user.role !== "owner") {
      return reply.code(403).send({ error: "Forbidden" });
    }
    const q = request.query as { period?: string; date?: string };
    const allowed = ["today", "yesterday", "last3", "last7", "last15"] as const;
    const p = q.period ?? "today";
    const period = allowed.includes(p as (typeof allowed)[number]) ? (p as (typeof allowed)[number]) : "today";
    const date = q.date?.match(/^\d{4}-\d{2}-\d{2}$/) ? q.date : undefined;
    return reply.send({ ...tickets.getOwnerDashboard(period, 800, date), retention: getRetentionStatus() });
  });

  app.get("/dashboard/owner/export", { onRequest: [authenticate] }, async (request, reply) => {
    if (request.user.role !== "owner") return reply.code(403).send({ error: "Forbidden" });
    const q = request.query as { period?: string };
    const allowed = ["today", "yesterday", "last3", "last7", "last15"] as const;
    const period = allowed.includes(q.period as (typeof allowed)[number])
      ? (q.period as (typeof allowed)[number])
      : "last15";
    const csv = buildOwnerExportCsv(period);
    const filename = `weighbridge-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    return reply
      .header("Content-Type", "text/csv; charset=utf-8")
      .header("Content-Disposition", `attachment; filename="${filename}"`)
      .send(csv);
  });

  app.patch<{ Params: { id: string } }>(
    "/tickets/:id",
    { onRequest: [authenticate, requireRoles("owner")] },
    async (request, reply) => {
      const id = Number(request.params.id);
      const body = request.body as { vehicleNo?: string; productId?: number };
      try {
        const ticket = tickets.ownerUpdateTicket(id, body, request.user);
        return reply.send({ ticket });
      } catch (e) {
        return reply.code(tickets.ruleErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/tickets/:id",
    { onRequest: [authenticate, requireRoles("owner")] },
    async (request, reply) => {
      const id = Number(request.params.id);
      try {
        return reply.send(tickets.deleteTicketPermanently(id, request.user));
      } catch (e) {
        return reply.code(tickets.ruleErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.get("/tickets", { onRequest: [authenticate] }, async (request, reply) => {
    const q = request.query as { limit?: string };
    const limit = Math.min(50, Number(q.limit ?? 20) || 20);
    if (request.user.role === "owner") {
      return reply.send({ tickets: tickets.listRecentTicketsForOwner(limit) });
    }
    return reply.send({ tickets: tickets.listRecentTickets(limit) });
  });

  app.get<{ Params: { vehicleNo: string } }>(
    "/vehicles/:vehicleNo/context",
    { onRequest: [authenticate] },
    async (request, reply) => {
      const ctx = tickets.getVehicleContext(request.params.vehicleNo);
      return reply.send(ctx);
    },
  );

  app.post("/tickets/first", { onRequest: [authenticate] }, async (request, reply) => {
    const parsed = firstBody.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Invalid body" });
    try {
      const ticket = tickets.createFirstWeight(parsed.data);
      return reply.code(201).send({ ticket });
    } catch (e) {
      const code = tickets.ruleErrorStatus(e);
      return reply.code(code).send({ error: e instanceof Error ? e.message : "Error" });
    }
  });

  app.post<{ Params: { id: string } }>(
    "/tickets/:id/second",
    { onRequest: [authenticate] },
    async (request, reply) => {
      const parsed = weightBody.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: "Invalid body" });
      const id = Number(request.params.id);
      if (!Number.isFinite(id)) return reply.code(400).send({ error: "Invalid id" });
      try {
        const ticket = tickets.completeSecondWeight({ ticketId: id, ...parsed.data });
        return reply.send({ ticket });
      } catch (e) {
        const code = tickets.ruleErrorStatus(e);
        return reply.code(code).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.get<{ Params: { id: string } }>(
    "/tickets/:id/slip",
    { onRequest: [authenticate] },
    async (request, reply) => {
      const id = Number(request.params.id);
      try {
        const text = tickets.getSlipText(id);
        return reply.type("text/plain").send(text);
      } catch (e) {
        const code = tickets.ruleErrorStatus(e);
        return reply.code(code).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post<{ Params: { id: string } }>(
    "/tickets/:id/cancel",
    { onRequest: [authenticate] },
    async (request, reply) => {
      const id = Number(request.params.id);
      const body = request.body as { reason?: string };
      try {
        const ticket = tickets.cancelTicket(id, body.reason ?? "", request.user);
        return reply.send({ ticket });
      } catch (e) {
        return reply.code(tickets.ruleErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post<{ Params: { vehicleNo: string } }>(
    "/vehicles/:vehicleNo/restart-first",
    { onRequest: [authenticate, requireRoles("manager", "owner")] },
    async (request, reply) => {
      const body = request.body as { reason?: string };
      try {
        const result = tickets.restartFirstWeight(
          request.params.vehicleNo,
          body.reason ?? "MGR01",
          request.user,
        );
        return reply.send(result);
      } catch (e) {
        return reply.code(tickets.ruleErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post<{ Params: { id: string } }>(
    "/tickets/:id/reprint",
    { onRequest: [authenticate, requireRoles("manager", "owner")] },
    async (request, reply) => {
      const id = Number(request.params.id);
      try {
        const result = tickets.reprintTicket(id, request.user);
        return reply.send(result);
      } catch (e) {
        return reply.code(tickets.ruleErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post<{ Params: { id: string } }>(
    "/tickets/:id/payment",
    { onRequest: [authenticate, requireRoles("operator", "manager", "owner")] },
    async (request, reply) => {
      const id = Number(request.params.id);
      const body = z
        .object({
          method: z.enum(["cash", "card", "credit", "b2b"]),
          amountPaise: z.number().int().min(0),
          ref: z.string().optional(),
        })
        .parse(request.body);
      try {
        const ticket = payments.recordTicketPayment(id, body, request.user);
        return reply.send({ ticket });
      } catch (e) {
        return reply.code(payments.paymentErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post<{ Params: { id: string } }>(
    "/tickets/:id/print",
    { onRequest: [authenticate] },
    async (request, reply) => {
      const id = Number(request.params.id);
      try {
        const t = tickets.listRecentTickets(500).find((x) => x.id === id);
        if (t?.status === "C") {
          return reply.code(400).send({ error: "Cancelled slip cannot be printed" });
        }
        const slipFile = tickets.markSlipPrinted(id);
        const text = tickets.getSlipText(id);
        return reply.send({ printed: true, slip: text, slipFile });
      } catch (e) {
        const code = tickets.ruleErrorStatus(e);
        return reply.code(code).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );
}