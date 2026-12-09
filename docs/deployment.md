# UniProject AI — Deployment Specification

## 1. Multi-Container Orchestration (`docker-compose.yml`)
The platform deploys with 5 core services:
1. **`frontend`**: Production Nginx container serving compiled Vite React static assets, reverse proxying `/api` and `/ws` to the backend.
2. **`backend`**: Uvicorn ASGI server running FastAPI application in multi-worker mode with Python 3.11+.
3. **`postgres`**: PostgreSQL 16 image with `pgvector` extension enabled (`pgvector/pgvector:pg16`).
4. **`redis`**: Redis Alpine image providing pub/sub messaging channels and worker queues.
5. **`storage`**: Local volume storage mounted securely or S3 MinIO object storage.

---

## 2. Environment Variables Configuration
Configured via `.env` file (see `.env.example` in repository root):
- `DATABASE_URL`: `postgresql+asyncpg://uniproject:uniproject_secret@postgres:5432/uniproject_db` (or SQLite fallback for zero-install dev)
- `JWT_SECRET`: 256-bit cryptographically random secret string.
- `JWT_REFRESH_SECRET`: 256-bit secret string for refresh tokens.
- `REDIS_URL`: `redis://redis:6379/0`
- `AI_API_KEY`: API key for Gemini / OpenAI / Ollama endpoint.
- `STORAGE_PATH`: Local directory path for binary document chunks and uploads.

---

## 3. Launching Locally & Migrations
```bash
# 1. Start all infrastructure and application services:
docker compose up --build -d

# 2. Apply database migrations:
docker compose exec backend alembic upgrade head

# 3. Seed demo accounts and academic data:
docker compose exec backend python -m app.utils.seed
```
