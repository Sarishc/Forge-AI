# 🚀 FORGE AI - Quick Reference Guide

## One-Liner Start

```bash
docker-compose up --build -d && sleep 30 && docker-compose exec api pnpm db:push && docker-compose exec api pnpm db:seed
```

## Essential Commands

### Start/Stop
```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f api
docker-compose logs -f agent
```

### Health Checks
```bash
# Check all services
docker-compose ps

# Check API health
curl http://localhost:8000/health

# Check Agent health
curl http://localhost:8001/health
```

### Database
```bash
# Run migrations
docker-compose exec api pnpm db:push

# Seed data
docker-compose exec api pnpm db:seed

# Open Prisma Studio
docker-compose exec api pnpm db:studio

# Reset database
docker-compose exec api pnpm db:reset
```

### Demos
```bash
# Run migration demo
./scripts/demo_migration.sh

# Run pipeline demo
./scripts/demo_pipeline_airflow.sh
```

## Quick API Examples

### Login
```bash
curl -X POST http://localhost:8000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@acme.test","password":"forgeadmin"}'
```

### Create Job
```bash
curl -X POST http://localhost:8000/v1/jobs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "Test Migration",
    "type": "MIGRATION_EXPAND_CONTRACT",
    "prompt": "Add verified column to users table",
    "projectId": "demo-project"
  }'
```

### List Jobs
```bash
curl http://localhost:8000/v1/jobs \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Access URLs

| Service | URL |
|---------|-----|
| Web UI | http://localhost:3000 |
| API Docs | http://localhost:8000/docs |
| Temporal | http://localhost:8080 |
| Airflow | http://localhost:8081 |
| Marquez | http://localhost:3001 |
| Prometheus | http://localhost:9090 |
| Jaeger | http://localhost:16686 |

## Default Credentials

| Service | Username | Password |
|---------|----------|----------|
| Web UI | admin@acme.test | forgeadmin |
| Airflow | admin | admin |
| Grafana | admin | admin |
| PostgreSQL | postgres | postgres |
| MySQL | demo_user | demo_pass |
| MongoDB | root | root |
| MinIO | minioadmin | minioadmin |

## Troubleshooting

### Services won't start
```bash
# Check Docker resources
docker system df

# Clean up
docker system prune -a

# Restart with fresh build
docker-compose down -v
docker-compose up --build
```

### Database connection issues
```bash
# Check Postgres
docker-compose exec postgres pg_isready

# Check connection
docker-compose exec postgres psql -U postgres -c "SELECT 1"
```

### Port conflicts
```bash
# Check what's using ports
lsof -i :3000
lsof -i :8000
lsof -i :8001

# Stop conflicting services or change ports in docker-compose.yml
```

### Out of disk space
```bash
# Check disk usage
docker system df

# Clean up images
docker image prune -a

# Clean up volumes
docker volume prune

# Clean up everything
docker system prune -a --volumes
```

## Development

### Install dependencies
```bash
pnpm install
cd apps/agent && poetry install
```

### Run in dev mode
```bash
# API
pnpm --filter @forge/api dev

# Agent
cd apps/agent && poetry run python -m forge_agent.main

# Web
pnpm --filter @forge/web dev
```

### Run tests
```bash
pnpm test
cd apps/agent && poetry run pytest
```

## Project Structure

```
forge-ai/
├── apps/           # Applications
├── packages/       # Shared code
├── db/            # Database
├── infra/         # Infrastructure
├── scripts/       # Utility scripts
└── airflow-dags/  # Airflow DAGs
```

## Environment Variables

Required in `.env`:
```bash
OPENAI_API_KEY=your-key-here
```

Optional:
```bash
FORGE_RUNNER=temporal       # or "bull"
FORGE_MODEL_LIGHT=gpt-3.5-turbo
FORGE_MODEL_HEAVY=gpt-4
GDPR_MODE=false
ANOMALY_DETECTOR=true
MOCK_SNOWFLAKE=true
MOCK_DATABRICKS=true
```

## Support

- **Docs**: README.md, SETUP_COMPLETE.md, FINAL_SUMMARY.md
- **API Docs**: http://localhost:8000/docs
- **Logs**: `docker-compose logs -f`

---

**Quick Start**: `docker-compose up -d && ./scripts/demo_migration.sh`
