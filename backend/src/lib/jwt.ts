import { FastifyInstance } from "fastify";

export function registerJwtHelpers(app: FastifyInstance) {
  // attach convenience helper (optional)
  app.decorate("auth", {
    signAccess(userId: string) {
      return app.jwt.sign({ sub: userId }, { expiresIn: process.env.JWT_ACCESS_TOKEN_EXP ?? "15m" });
    }
  });
}
