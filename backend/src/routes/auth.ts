import { FastifyInstance } from "fastify";
import { z } from "zod";
import bcrypt from "bcryptjs";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export async function registerAuthRoutes(app: FastifyInstance) {
  app.post("/register", async (req, reply) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.errors });
    const { email, password, name } = parsed.data;

    const existing = await app.prisma.user.findUnique({ where: { email } });
    if (existing) return reply.status(409).send({ error: "Email already in use" });

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await app.prisma.user.create({
      data: { email, name, hashedPassword }
    });

    return reply.status(201).send({ id: user.id, email: user.email, name: user.name });
  });

  app.post("/login", async (req, reply) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.errors });
    const { email, password } = parsed.data;

    const user = await app.prisma.user.findUnique({ where: { email } });
    if (!user) return reply.status(401).send({ error: "Invalid credentials" });

    const valid = await bcrypt.compare(password, user.hashedPassword);
    if (!valid) return reply.status(401).send({ error: "Invalid credentials" });

    const accessToken = app.jwt.sign({ sub: user.id }, { expiresIn: process.env.JWT_ACCESS_TOKEN_EXP ?? "15m" });

    // create opaque refresh token
    const crypto = await import("crypto");
    const refreshToken = crypto.randomBytes(48).toString("hex");
    const refreshHash = await bcrypt.hash(refreshToken, 12);
    const expiresAt = new Date(Date.now() + (parseDuration(process.env.JWT_REFRESH_TOKEN_EXP ?? "7d")));

    await app.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: refreshHash, expiresAt }
    });

    return reply.send({ accessToken, refreshToken });
  });

  app.post("/refresh", async (req, reply) => {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (!refreshToken) return reply.status(400).send({ error: "refreshToken required" });

    const tokens = await app.prisma.refreshToken.findMany({
      where: { expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      take: 50
    });

    for (const t of tokens) {
      const ok = await bcrypt.compare(refreshToken, t.tokenHash);
      if (ok) {
        // issue new access token
        const accessToken = app.jwt.sign({ sub: t.userId }, { expiresIn: process.env.JWT_ACCESS_TOKEN_EXP ?? "15m" });
        return reply.send({ accessToken });
      }
    }

    return reply.status(401).send({ error: "invalid refresh token" });
  });

  app.get("/me", { preHandler: [app.authenticate ?? ((req, reply) => reply)] } as any, async (req, reply) => {
    // simple helper: fastify-jwt decorates request.user after verify
    // but here we verify manually so types are simple
    try {
      const payload = await app.jwt.verify((req.headers.authorization || "").replace(/^Bearer\s+/, ""));
      const userId = (payload as any).sub as string;
      const user = await app.prisma.user.findUnique({ where: { id: userId } });
      return reply.send({ id: user?.id, email: user?.email, name: user?.name });
    } catch (err) {
      return reply.status(401).send({ error: "unauthenticated" });
    }
  });
}

function parseDuration(spec: string) {
  // supports "15m", "7d" etc. minimal implementation for env parsing
  const m = spec.match(/^(\d+)([smhd])$/);
  if (!m) return 1000 * 60 * 60 * 24 * 7; // default 7 days
  const v = Number(m[1]);
  const unit = m[2];
  switch (unit) {
    case "s":
      return v * 1000;
    case "m":
      return v * 60 * 1000;
    case "h":
      return v * 60 * 60 * 1000;
    case "d":
      return v * 24 * 60 * 60 * 1000;
  }
  return v;
}
