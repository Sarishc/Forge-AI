# FORGE AI - Enterprise Data Engineer Platform

🚀 **FORGE** is an enterprise-grade, Ardent-style "AI Data Engineer" platform that helps data teams build/edit pipelines, perform schema migrations, run idempotent backfills, enforce DQ checks, auto-debug failures, and self-heal — all from natural language prompts.

## ✨ Features

### Core Platform
- **Natural Language Interface**: Describe data engineering tasks in plain English
- **AI-Powered Planning**: Intelligent task planning with risk assessment
- **Safe Mode Approvals**: Human-in-the-loop for high-risk operations
- **Multi-Connector Support**: Snowflake, Databricks, Postgres, MySQL, MongoDB, Supabase, Airflow
- **Real-time Execution**: Live logs, progress tracking, and artifact management
- **Comprehensive Audit**: Full audit trail and compliance logging

### Enterprise Features
- **Multi-Tenant Architecture**: Isolated workspaces with RBAC
- **Vector Memory**: AI learns from past runs, schemas, and fixes
- **Data Lineage**: OpenLineage integration for dataset tracking
- **Anomaly Detection**: ML-powered monitoring and alerting
- **Policy Engine**: Configurable governance and approval workflows
- **SIEM Integration**: Security event streaming to external systems

### Developer Experience
- **REST + WebSocket APIs**: Real-time event streaming
- **TypeScript & Python SDKs**: Easy integration
- **CLI Tools**: Command-line interface for automation
- **OpenAPI Documentation**: Auto-generated API docs
- **Docker Compose**: Complete local development stack

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web UI        │    │   API Gateway   │    │   AI Agent      │
│   (Next.js)     │◄──►│   (Fastify)     │◄──►│   (Python)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         └──────────────►│   Orchestrator  │◄─────────────┘
                        │   (Temporal)    │
                        └─────────────────┘
                                 │
                        ┌─────────────────┐
                        │   Connectors    │
                        │   & Workers     │
                        └─────────────────┘
                                 │
         ┌─────────────────────────────────────────────┐
         │           Data Sources                      │
         │  ┌─────────┐ ┌─────────┐ ┌─────────┐      │
         │  │Postgres │ │MySQL    │ │MongoDB  │ ...  │
         │  └─────────┘ └─────────┘ └─────────┘      │
         └─────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- **Docker & Docker Compose**: Version 20.10+
- **Node.js**: Version 18+
- **pnpm**: Package manager
- **Python**: Version 3.11+
- **Poetry**: Python package manager

### 1. Clone and Setup

```bash
git clone <repository-url>
cd forge-ai
cp env.example .env
```

### 2. Configure Environment

Edit `.env` file with your settings:

```bash
# Required: OpenAI API Key
OPENAI_API_KEY="your-openai-api-key"

# Optional: Feature flags
FORGE_RUNNER="temporal"  # or "bull"
MOCK_SNOWFLAKE="true"
MOCK_DATABRICKS="true"
```

### 3. Start the Platform

```bash
# Start all services
docker-compose up --build

# Or start in background
docker-compose up -d --build
```

### 4. Seed Demo Data

```bash
# Run database migrations and seed data
docker-compose exec api pnpm db:push
docker-compose exec api pnpm db:seed
```

### 5. Access the Platform

| Service | URL | Credentials |
|---------|-----|-------------|
| **Web UI** | http://localhost:3000 | admin@acme.test / forgeadmin |
| **API Docs** | http://localhost:8000/docs | - |
| **Temporal UI** | http://localhost:8080 | - |
| **Airflow UI** | http://localhost:8081 | admin / admin |
| **Marquez UI** | http://localhost:3001 | - |
| **Grafana** | http://localhost:3001 | admin / admin |

## 🎯 Demo Workflows

### 1. Migration Demo

```bash
# Run the complete migration workflow
./scripts/demo_migration.sh
```

This demonstrates:
- Natural language prompt → AI planning
- Safe Mode approval workflow
- Schema migration execution
- Data backfill with validation
- Real-time log streaming

### 2. Pipeline Demo

```bash
# Run the Airflow pipeline creation demo
./scripts/demo_pipeline_airflow.sh
```

This demonstrates:
- Pipeline creation from natural language
- Airflow DAG generation
- ETL workflow deployment
- Data quality checks

### 3. Manual Testing

1. **Login** at http://localhost:3000
2. **Create Job** using the chat interface
3. **Review Plan** and approve if needed
4. **Monitor Execution** with real-time logs
5. **View Results** in the dashboard

## 📚 API Usage

### JavaScript/TypeScript SDK

```typescript
import { Forge } from '@forge/ai';

const forge = new Forge({
  apiUrl: 'http://localhost:8000',
  apiKey: 'your-api-key'
});

// Create a migration job
const job = await forge.jobs.create({
  name: 'Add User Analytics',
  type: 'MIGRATION_EXPAND_CONTRACT',
  prompt: 'Add analytics columns to users table',
  projectId: 'demo-project'
});

// Stream events
for await (const event of forge.events.stream()) {
  console.log('Event:', event);
}
```

### Python SDK

```python
from forge_ai import Forge

forge = Forge(
    api_url='http://localhost:8000',
    api_key='your-api-key'
)

# Create a backfill job
job = forge.jobs.create(
    name='Historical Data Backfill',
    type='BACKFILL_CHUNKED',
    prompt='Backfill user activity data for last 6 months',
    project_id='demo-project'
)

# Get job status
status = forge.jobs.get(job.id)
print(f"Job status: {status.status}")
```

### CLI Usage

```bash
# Login
forge login

# Create job
forge job create \
  --name "Data Quality Check" \
  --type "DQ_CHECKS" \
  --prompt "Check for duplicate emails in users table"

# Stream logs
forge logs --follow --job-id <job-id>

# Approve pending request
forge approve <approval-id>
```

## 🔧 Development

### Project Structure

```
forge-ai/
├── apps/                    # Applications
│   ├── api/                # Fastify API Gateway
│   ├── web/                # Next.js Web UI
│   ├── agent/              # Python AI Agent
│   ├── orchestrator/       # Temporal Worker
│   └── workers/            # Connector Workers
├── packages/               # Shared packages
│   ├── shared/             # Types & schemas
│   ├── sdk-js/             # TypeScript SDK
│   ├── sdk-py/             # Python SDK
│   └── cli/                # CLI tools
├── db/                     # Database
│   ├── prisma/             # Schema & migrations
│   └── seeds/              # Seed data
├── infra/                  # Infrastructure
│   ├── docker/             # Docker configs
│   ├── k8s/                # Kubernetes manifests
│   └── terraform/          # Terraform modules
└── scripts/                # Utility scripts
```

### Running Tests

```bash
# Run all tests
pnpm test

# Run specific test suites
pnpm --filter @forge/api test
pnpm --filter @forge/web test
cd apps/agent && poetry run pytest
```

### Building for Production

```bash
# Build all applications
pnpm build

# Build Docker images
docker-compose build

# Deploy with Docker Compose
docker-compose -f docker-compose.prod.yml up -d
```

## 🔐 Security & Compliance

### Authentication & Authorization
- **JWT-based** authentication with refresh tokens
- **RBAC** with Owner/Admin/Operator/Viewer roles
- **SSO Integration** (OIDC/SAML) support
- **Tenant isolation** with Row-Level Security

### Secrets Management
- **Vault Integration** (HashiCorp Vault, AWS Secrets Manager)
- **No plaintext secrets** in database
- **Encrypted credentials** with vault references

### Audit & Compliance
- **Complete audit trail** for all operations
- **SIEM integration** for security monitoring
- **GDPR compliance** with data export/deletion
- **SOC2 ready** with configurable policies

## 📊 Monitoring & Observability

### Metrics (Prometheus)
- Request latency and throughput
- Job execution metrics
- Resource utilization
- Error rates and success rates

### Logging (Structured JSON)
- Centralized logging with correlation IDs
- Log levels per service
- PII redaction in GDPR mode

### Tracing (OpenTelemetry)
- Distributed tracing across services
- Performance bottleneck identification
- Request flow visualization

### Dashboards (Grafana)
- Pre-built dashboards for key metrics
- Custom dashboard support
- Alerting integration

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch
3. **Make** your changes
4. **Add** tests for new functionality
5. **Submit** a pull request

### Development Guidelines

- Follow TypeScript/Python style guides
- Add comprehensive tests
- Update documentation
- Ensure all CI checks pass

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: [docs.forge.ai](https://docs.forge.ai)
- **Issues**: [GitHub Issues](https://github.com/forge-ai/forge/issues)
- **Discussions**: [GitHub Discussions](https://github.com/forge-ai/forge/discussions)
- **Email**: support@forge.ai

## 🎉 Acknowledgments

- Built with ❤️ by the FORGE team
- Inspired by [Ardent](https://www.ardentlabs.ai/) and modern data engineering practices
- Powered by open source technologies

---

**Ready to revolutionize your data engineering workflow?** 🚀

Start with our [Quick Start Guide](#-quick-start) or explore the [Demo Workflows](#-demo-workflows) to see FORGE in action!
