import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import fastifyJwt from "fastify-jwt";
import pino from "pino";
import { registerAuthRoutes } from "./routes/auth";
import { prismaPlugin } from "./plugins/prisma";
import { initChatSocket } from "./sockets/chat";

export async function build() {
  const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
  const app = Fastify({ logger });

  // Register basic plugins
  app.register(fastifyCors, {
    origin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
    credentials: true
  });

  app.register(fastifyJwt, {
    secret: process.env.JWT_ACCESS_TOKEN_SECRET ?? "dangerous_dev_secret"
  });

  app.register(prismaPlugin);

  // Health
  app.get("/healthz", async () => ({ status: "ok" }));

  // Routes
  app.register(registerAuthRoutes, { prefix: "/api/auth" });

  // Socket (attach after server created)
  initChatSocket(app);

  return app;
}

export default build;
