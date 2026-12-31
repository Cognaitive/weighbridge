export type JwtUser = {
  sub: number;
  username: string;
  role: "operator" | "manager" | "owner";
  displayName: string;
};

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: JwtUser;
    user: JwtUser;
  }
}