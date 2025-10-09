# FORGE - AI Data Engineer Platform

A production-ready AI Data Engineer platform that lets users connect their data stack and describe tasks in natural language. The system plans and executes pipeline creation/edits, schema migrations, idempotent backfills, data quality checks, and debugging/self-healing operations.

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 18+ and pnpm
- Python 3.11+ and Poetry
- Git

### 1. Clone and Setup

```bash
git clone <repository-url>
cd forge-ai

# Copy environment file
cp env.example .env

# Install dependencies
pnpm install
cd apps/agent && poetry install && cd ../..
```

### 2. Start the Platform

```bash
# Start all services
docker-compose up -d

# Wait for services to be healthy
docker-compose ps
```

### 3. Access the Platform

- **Web UI**: http://localhost:3000
- **API Documentation**: http://localhost:8000/docs
- **Temporal UI**: http://localhost:8080
- **Airflow UI**: http://localhost:8081 (admin/admin)

### 4. Login and Explore

**Demo Credentials:**
- Email: `admin@acme.test`
- Password: `forgeadmin`

## 🎯 Demo Migration

Run the complete demo migration workflow:

```bash
# Make script executable
chmod +x scripts/demo_migration.sh

# Run demo migration
./scripts/demo_migration.sh
```

This will:
1. Create a migration job via API
2. Generate an AI plan with approval requirements
3. Approve the migration
4. Execute with live logs
5. Verify results

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js UI    │    │  Fastify API    │    │  Python Agent   │
│   (Port 3000)   │◄──►│   (Port 8000)   │◄──►│   (Port 8001)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   WebSocket     │    │   PostgreSQL    │    │   Temporal.io   │
│   Events        │    │   (Port 5432)   │    │   (Port 7233)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Data Connectors                             │
│  PostgreSQL  MySQL  MongoDB  Snowflake  Databricks  Airflow   │
└─────────────────────────────────────────────────────────────────┘
```

## 📁 Project Structure

```
forge-ai/
├── apps/
│   ├── api/                 # Fastify REST+WS API
│   ├── web/                 # Next.js UI
│   ├── orchestrator/        # Temporal worker
│   ├── agent/               # Python LLM agent
│   └── workers/             # Node.js connector workers
├── packages/
│   ├── sdk-js/              # TypeScript SDK
│   ├── sdk-py/              # Python SDK
│   └── shared/              # Shared types and schemas
├── db/
│   ├── prisma/              # Database schema
│   └── seeds/               # Seed data
├── infra/
│   ├── docker/              # Dockerfiles
│   ├── k8s/                 # Kubernetes manifests
│   └── terraform/           # AWS infrastructure
└── docs/                    # Documentation
```

## 🔧 Development

### Local Development

```bash
# Install dependencies
pnpm install

# Start individual services
pnpm --filter @forge/api dev
pnpm --filter @forge/web dev
pnpm --filter @forge/orchestrator dev

# Or start all services
pnpm run dev
```

### Database Management

```bash
# Generate Prisma client
pnpm run db:generate

# Run migrations
pnpm run db:migrate

# Seed database
pnpm run db:seed

# Reset database
pnpm run db:reset
```

### Python Agent

```bash
cd apps/agent

# Install dependencies
poetry install

# Run agent
poetry run python -m uvicorn forge_agent.main:app --reload
```

## 📚 SDK Usage

### TypeScript/JavaScript

```typescript
import { Forge } from '@forge/ai';

const forge = new Forge('your-api-key', 'http://localhost:8000');

// Create a migration job
const job = await forge.createJob({
  projectId: 'project-123',
  type: 'MIGRATION',
  prompt: 'Add a unique index on the email column',
  safeMode: true
});

// Subscribe to events
forge.subscribe('job.completed', (event) => {
  console.log('Job completed:', event.payload);
});
```

### Python

```python
from forge_ai import Forge

forge = Forge('your-api-key', 'http://localhost:8000')

# Create a migration job
job = forge.create_job({
    'projectId': 'project-123',
    'type': 'MIGRATION',
    'prompt': 'Add a unique index on the email column',
    'safeMode': True
})

# Stream events
async for event in forge.events():
    if event['type'] == 'job.completed':
        print('Job completed:', event['payload'])
```

## 🔐 Security & Safe Mode

FORGE implements comprehensive Safe Mode policies:

- **DDL Operations**: Require approval for schema changes
- **Large DML**: Approval for operations >100k rows
- **Terminal Access**: Forbidden by default
- **External Connections**: Require approval for external API calls

## 🚦 Monitoring & Observability

- **Metrics**: Prometheus-compatible `/metrics` endpoint
- **Logs**: Structured JSON logging with Pino
- **Traces**: OpenTelemetry integration
- **Audit**: Complete audit trail for all operations
- **WebSocket**: Real-time event streaming

## 🧪 Testing

```bash
# Run tests
pnpm run test

# Run specific test suites
pnpm --filter @forge/api test
pnpm --filter @forge/web test

# Python tests
cd apps/agent && poetry run pytest
```

## 🚀 Deployment

### Docker Compose (Production)

```bash
# Production deployment
docker-compose -f docker-compose.prod.yml up -d
```

### Kubernetes

```bash
# Deploy to Kubernetes
helm install forge ./infra/k8s/forge
```

### AWS (Terraform)

```bash
# Deploy infrastructure
cd infra/terraform
terraform init
terraform plan
terraform apply
```

## 📖 Documentation

- [Getting Started Guide](docs/product/README.md)
- [API Documentation](docs/api/README.md)
- [Safe Mode Policies](docs/product/safe-mode.md)
- [Connector Setup](docs/product/connectors.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Issues**: GitHub Issues
- **Discussions**: GitHub Discussions
- **Documentation**: [docs/](docs/)

---

**FORGE** - Making data engineering accessible through AI 🚀
