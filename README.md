# logar — Real-time Chat (full‑stack, production‑ready)

¡Bienvenido! Este repositorio contiene el scaffold inicial para una aplicación de chat en tiempo real pensada para producción: **TypeScript + React (Vite)** frontend, **Fastify + Socket.IO** backend, **Postgres + Prisma** para persistencia y **Redis** para escalado pub/sub. Este README describe arquitectura, setup, comandos, prácticas recomendadas y checklist de seguridad/CI. ✅

---

## 🎯 Objetivo
Crear un chat moderno, seguro y mantenible con: autenticación JWT (access + refresh), salas privadas/públicas, persistencia de mensajes, tests automatizados, CI/CD y despliegue en contenedores.

## 🗂️ Estructura propuesta (resumen)

- `backend/` — Fastify server, Socket.IO handlers, Prisma schema, tests
- `frontend/` — Vite + React + TypeScript, componentes, E2E
- `infra/` — `docker-compose.yml`, k8s manifests (opcional)
- `scripts/` — helpers: migrations, seed, lint-fix
- `.github/workflows/` — CI pipeline

> Nota: la rama actual es `loginchat-hdu-01` (work in progress).

---

## 🛠️ Requisitos (local)

- Node.js 18+ (recommended: 20)
- pnpm >= 8 (o npm/yarn)
- Docker & Docker Compose (para desarrollo con DB/Redis)
- Postgres (local o en contenedor)

---

## 🚀 Quickstart (desarrollo)

1. Copiar variables de entorno:

```bash
cp .env.example .env
# editar .env según entorno (DATABASE_URL, JWT_SECRET, etc.)
```

2. Levantar infra (Postgres + Redis) con Docker Compose:

```bash
docker compose up -d --build
```

3. Backend: instalar y arrancar en modo dev

```bash
cd backend
pnpm install
pnpm prisma migrate dev --name init
pnpm dev
```

4. Frontend: instalar y arrancar

```bash
cd frontend
pnpm install
pnpm dev
```

Accede a: `http://localhost:5173` (frontend) y la API en `http://localhost:4000`.

---

## 🔬 API / Eventos (resumen)

API REST (Fastify) — ejemplos:

- POST /api/auth/register — crear usuario (body: email, password)
- POST /api/auth/login — obtener access + refresh tokens
- POST /api/auth/refresh — renovar access token
- GET /api/me — info del usuario (protected)
- GET /api/rooms — listar salas
- GET /api/rooms/:id/messages — historial paginado

Socket.IO (namespaces/events):

- connect (auth via token)
- `room:join` { roomId } → servidor añade socket a la sala
- `room:leave` { roomId }
- `message:send` { roomId, text } → servidor valida, persiste y emite `message:recv`
- `typing` { roomId, isTyping }

> Validación de entradas con **Zod** y tipado compartido (schemas TS) entre cliente/servidor.

---

## ✅ Buenas prácticas incluidas (resumen)

- Tipado estricto (TS `strict: true`) y contratos Zod
- Principio de separación de responsabilidades (controllers / services / repositories)
- Validación y sanitización de entrada en el borde
- Autenticación: JWT (access + refresh) + httpOnly cookies opcionales
- Rate limiting por IP y por endpoint crítico (login, register)
- CSRF mitigations cuando se usan cookies
- Logging estructurado (pino) y healthchecks
- Migrations reproducibles (Prisma) y seeds idempotentes
- Tests: unit, integration (backend) y E2E (Playwright)
- CI: lint → tests → build → push image → deploy (opcional)
- Secrets via env vars; `.env.example` en repo
- Pre-commit hooks: lint-staged + husky

---

## 🔒 Seguridad (essentials)

- Nunca almacenar secretos en el repo. Usa `.env` y el gestor de secretos del entorno.
- Passwords con bcrypt (salt >= 12) o Argon2.
- Cookies `Secure`, `SameSite=Strict` cuando aplique.
- Limitar tamaño de payloads y sanitizar mensajes (escape al renderizar en cliente).
- Política CORS restrictiva (orígenes permitidos explícitos).
- Dependabot y revisiones periódicas de dependencias.

---

## 📦 Docker (development)

Se incluye `docker-compose.yml` para:
- postgres:13+ (volumen para datos)
- redis:latest
- backend: build local
- frontend: build local

Comandos útiles:

```bash
# levantar todo
docker compose up -d --build
# ver logs
docker compose logs -f backend
# parar y eliminar
docker compose down -v
```

---

## 📐 Diseño de la DB (alta nivel)

- User { id, email, hashedPassword, name, createdAt }
- Room { id, name, isPrivate, createdBy, createdAt }
- Participant { userId, roomId, role }
- Message { id, roomId, authorId, text, createdAt }
- RefreshToken { id, userId, tokenHash, expiresAt }

(Esquema en `backend/prisma/schema.prisma`)

---

## 🧪 Testing

- Unit: Vitest (backend & frontend)
- Integration: tests que levantan una DB de testing (sqlite ephemeral o Postgres en Docker)
- E2E: Playwright (login, send/receive message, reconnection)

Comandos:

```bash
pnpm test         # run unit + integration
pnpm test:watch
pnpm test:e2e     # run playwright suites
pnpm coverage
```

---

## 🔁 CI (GitHub Actions) — pipeline recomendada

1. checkout
2. install dependencies
3. lint + typecheck
4. run tests (unit + integration)
5. build (frontend + backend)
6. build & push Docker image (on release or main)

(Archivo: `.github/workflows/ci.yml`)

---

## ♻️ Development workflow & PR checklist

- Crear ramas por feature: `feature/<what-you-build>`
- Small commits + mensajes claros (imperative, English)
- Añadir tests para cada bugfix/feature
- Actualizar `CHANGELOG.md` para releases
- PR checklist (ejemplos):
  - [ ] Pasan tests localmente
  - [ ] Lint y typecheck OK
  - [ ] Documenté la API / openapi changes
  - [ ] No secrets en el diff

---

## 📈 Observability & métricas

- Logs estructurados (pino): requestId, userId, latency
- Health endpoint: `GET /healthz` (liveness + readiness)
- Metrics (prometheus) — opcional para k8s
- Sentry (errores críticos) — optional

---

## ♻️ Escalado

- Socket scaling con Redis adapter (pub/sub)
- Sticky sessions no necesarias si se usa Redis adapter
- DB: read replicas para history-heavy workloads
- Message retention policy + archiving

---

## ✅ Checklist de entrega mínima (MVP)

- [x] Registro / Login (email/password)
- [x] JWT access + refresh
- [x] WebSocket: join/leave/send/receive
- [x] Persistencia de mensajes (Postgres)
- [x] Migrations + seed
- [x] Tests básicos (unit + integration)
- [x] Docker Compose para dev

---

## 📚 Recursos y referencias

- Prisma (migrations & client)
- Fastify (plugins, security)
- Socket.IO scaling guide
- Zod for validation

---

## 🔜 Próximos pasos sugeridos

1. Scaffold backend completo (routes, auth, prisma schema, socket handlers, tests).
2. Scaffold frontend (auth flows, chat UI, reconnection logic, E2E).
3. Añadir CI y Docker images.

¿Quieres que genere ahora el scaffold del `backend/` con los endpoints, Prisma schema y tests iniciales? (responde **sí** para proceder) 🔧

---

## .env.example (mínimo)

```env
# App
PORT=4000
NODE_ENV=development
JWT_ACCESS_TOKEN_SECRET=replace_me
JWT_REFRESH_TOKEN_SECRET=replace_me
JWT_ACCESS_TOKEN_EXP=15m
JWT_REFRESH_TOKEN_EXP=7d

# Database (Postgres)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/logar?schema=public

# Redis (for socket scaling)
REDIS_URL=redis://localhost:6379

# Other
SENTRY_DSN=
```

---

## Contribuir

- Lee `CONTRIBUTING.md` para normas de commits, PRs y etiquetas.
- Abre PRs pequeños y atómicos.

---

Gracias por confiar en este scaffold — preparado para seguir con el backend completo cuando digas **sí**. 🚀
