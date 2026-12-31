import type { FastifyRequest } from "fastify";

export async function authenticate(request: FastifyRequest) {
  await request.jwtVerify();
}

export function requireRoles(...roles: Array<"operator" | "manager" | "owner">) {
  return async (request: FastifyRequest) => {
    await request.jwtVerify();
    if (!roles.includes(request.user.role)) {
      const err = new Error("Insufficient role") as Error & { statusCode: number };
      err.statusCode = 403;
      throw err;
    }
  };
}