import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { authenticate, requireRoles } from "../plugins/auth.js";
import * as shift from "../services/shift.js";
import * as payments from "../services/payments.js";

export async function shiftRoutes(app: FastifyInstance) {
  app.get("/payments/rate", { onRequest: [authenticate] }, async () => ({
    ratePaisePerTon: shift.getRatePaisePerTon(),
  }));

  app.get("/shifts/current", { onRequest: [authenticate] }, async (request, reply) => {
    const view = shift.getShiftMoneyView(request.user);
    return reply.send(view);
  });

  app.get(
    "/shifts/recent",
    { onRequest: [authenticate, requireRoles("manager", "owner")] },
    async (_request, reply) => {
      return reply.send({ shifts: shift.listRecentClosedShifts(8) });
    },
  );

  app.get<{ Params: { ticketId: string } }>(
    "/shifts/suggest/:ticketId",
    { onRequest: [authenticate] },
    async (request, reply) => {
      const id = Number(request.params.ticketId);
      const row = payments.getTicketForSuggest(id);
      if (!row) return reply.code(404).send({ error: "Ticket not found" });
      return reply.send({
        ticketId: id,
        netKg: row.netKg,
        suggestedAmountPaise: payments.suggestTicketAmountPaise(row.netKg),
        ratePaisePerTon: shift.getRatePaisePerTon(),
      });
    },
  );

  app.post(
    "/shifts/open",
    { onRequest: [authenticate, requireRoles("operator", "manager", "owner")] },
    async (request, reply) => {
      const body = z.object({ openingFloatPaise: z.number().int().min(0) }).parse(request.body);
      try {
        const s = shift.openShift(body.openingFloatPaise, request.user);
        return reply.send({ shift: s });
      } catch (e) {
        return reply.code(shift.shiftErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post(
    "/shifts/close",
    { onRequest: [authenticate, requireRoles("manager", "owner")] },
    async (request, reply) => {
      const body = z
        .object({
          declaredCashPaise: z.number().int().min(0),
          notes: z.string().optional(),
        })
        .parse(request.body);
      try {
        const result = shift.closeShift(body.declaredCashPaise, body.notes, request.user);
        return reply.send(result);
      } catch (e) {
        return reply.code(shift.shiftErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post(
    "/shifts/transfer-safe",
    { onRequest: [authenticate, requireRoles("manager", "owner")] },
    async (request, reply) => {
      const body = z
        .object({ amountPaise: z.number().int().positive(), note: z.string().optional() })
        .parse(request.body);
      try {
        return reply.send(shift.transferToSafe(body.amountPaise, body.note, request.user));
      } catch (e) {
        return reply.code(shift.shiftErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post(
    "/shifts/expense",
    { onRequest: [authenticate, requireRoles("operator", "manager", "owner")] },
    async (request, reply) => {
      const body = z.object({ amountPaise: z.number().int().positive(), note: z.string().min(1) }).parse(request.body);
      try {
        return reply.send(shift.addDrawerExpense(body.amountPaise, body.note, request.user));
      } catch (e) {
        return reply.code(shift.shiftErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );

  app.post(
    "/shifts/recharge",
    { onRequest: [authenticate, requireRoles("manager", "owner")] },
    async (request, reply) => {
      const body = z
        .object({ amountPaise: z.number().int().positive(), note: z.string().optional() })
        .parse(request.body);
      try {
        return reply.send(shift.addDrawerRecharge(body.amountPaise, body.note, request.user));
      } catch (e) {
        return reply.code(shift.shiftErrorStatus(e)).send({ error: e instanceof Error ? e.message : "Error" });
      }
    },
  );
}