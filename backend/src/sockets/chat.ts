import { FastifyInstance } from "fastify";
import { Server as IOServer, Socket } from "socket.io";

type MessageSend = { roomId: string; text: string };

export function initChatSocket(app: FastifyInstance) {
  // attach socket.io to underlying http server
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore - Fastify server exists after instantiation
  const io = new IOServer(app.server, {
    cors: { origin: process.env.CORS_ORIGIN ?? "http://localhost:5173", credentials: true }
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error("Authentication error"));
    try {
      const payload = await app.jwt.verify(token);
      (socket as any).user = { id: (payload as any).sub };
      next();
    } catch (err) {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = (socket as any).user;
    app.log.info({ userId: user?.id }, "socket:connected");

    socket.on("room:join", (roomId: string) => {
      socket.join(roomId);
      socket.emit("room:joined", { roomId });
    });

    socket.on("room:leave", (roomId: string) => {
      socket.leave(roomId);
    });

    socket.on("message:send", async (payload: MessageSend, cb?: (err?: string, msg?: any) => void) => {
      try {
        if (!payload?.roomId || !payload?.text) throw new Error("invalid payload");
        const msg = await app.prisma.message.create({
          data: { roomId: payload.roomId, authorId: user.id, text: payload.text }
        });
        io.to(payload.roomId).emit("message:recv", {
          id: msg.id,
          roomId: msg.roomId,
          authorId: msg.authorId,
          text: msg.text,
          createdAt: msg.createdAt
        });
        cb?.(undefined, { ok: true });
      } catch (err: any) {
        cb?.(err?.message ?? "error");
      }
    });

    socket.on("disconnect", () => {
      app.log.info({ userId: user?.id }, "socket:disconnected");
    });
  });
}
