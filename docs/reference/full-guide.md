# FORGE v3 - Enterprise AI Data Engineer Platform

🚀 **FORGE v3** is the world's most advanced AI Data Engineer platform, combining **Ardent AI's** autonomous operations with **Matillion MAIA's** natural language ELT capabilities.

Transform plain English into production-ready data pipelines:
> *"Load Salesforce data into Snowflake, join with CRM users, and schedule daily at 6 AM"*

**→ Instant executable ELT pipeline with governance, monitoring, and approval workflows.**

## ✨ What Makes FORGE v3 Special

### 🎯 MAIA-Style Natural Language ELT Builder
- **Speak Your Pipeline**: Convert natural language to executable data pipelines
- **Smart Connector Detection**: Automatically identifies Salesforce, Snowflake, S3, Kafka, etc.
- **SQL Generation**: Transforms descriptions like "join with users" into optimized SQL
- **Schedule Parsing**: Understands "daily at 6 AM" or "every 2 hours"
- **Auto DQ Checks**: Generates data quality rules automatically

### 🧠 Context-Aware Intelligence
- **Adaptive Model Routing**: Uses GPT-3.5 for SQL, GPT-4 for complex reasoning
- **Vector Memory**: Learns from schemas, past runs, and fixes
- **Planner-Verifier-Executor**: Multi-stage validation before execution
- **Cost Optimization**: Tracks token usage and recommends savings

### 💡 Assisted Transformation Development
- **Inline SQL Suggestions**: Real-time completions as you type
- **Fix This Transformation**: AI auto-fixes broken queries
- **Explain This Join**: Plain English explanations of complex SQL
- **Optimization Hints**: Suggests indexes, filter pushdown, join reordering
- **Validation**: Schema validation + common issue detection

### 📊 Conversational Insights
- **Query Your Data**: "Show failed jobs last night"
- **Compare Metrics**: "Compare daily pipeline runtimes"
- **Explain Failures**: "Why did DQ check fail yesterday?"
- **Explore Lineage**: "Which pipelines feed table 'users_clean'?"

### 🚀 Enterprise DevOps
- **Environment Promotion**: dev → staging → prod with policy enforcement
- **Version Control**: Semantic versioning with auto-generated changelogs
- **Rollback Manager**: One-click rollback to any previous version
- **Diff Viewer**: See exactly what changes before promoting

### Core Platform
- **Safe Mode Approvals**: Human-in-the-loop for high-risk operations
- **Multi-Connector Support**: Snowflake, Databricks, Postgres, MySQL, MongoDB, Supabase, Airflow
- **Real-time Execution**: Live logs, progress tracking, and artifact management
- **Comprehensive Audit**: Full audit trail and compliance logging

### Enterprise Features
- **Multi-Tenant Architecture**: Isolated workspaces with RBAC (Owner/Admin/Operator/Viewer)
- **Vector Memory**: pgvector-powered context storage with temporal decay
- **Data Lineage**: OpenLineage + Marquez for dataset + column-level tracking
- **Anomaly Detection**: ML-powered monitoring with auto-remediation
- **Policy Engine**: Configurable governance and approval workflows
- **SIEM Integration**: Audit streaming to Datadog, Splunk, or custom webhooks
- **SSO Ready**: OIDC/SAML integration (Okta, Google, Azure AD)
- **Secrets Management**: HashiCorp Vault + AWS Secrets Manager
- **GDPR Compliance**: PII redaction, data export/deletion on request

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

### 1. Natural Language Pipeline Creation (NEW in v3)

```typescript
// Using the MAIA-style pipeline builder
const forge = new Forge({ apiUrl: 'http://localhost:8000', apiKey: 'your-key' });

const pipeline = await forge.pipelines.createFromPrompt({
  prompt: "Load Salesforce contacts into Snowflake, " +
          "join with user activity data, " +
          "aggregate daily metrics, " +
          "and schedule to run every 6 hours",
  projectId: 'demo-project'
});

console.log(`Created pipeline: ${pipeline.name}`);
console.log(`Steps: ${pipeline.steps.length}`);
console.log(`Schedule: ${pipeline.schedule.description}`);
```

### 2. Assisted SQL Development (NEW in v3)

```typescript
// Get real-time SQL suggestions
const assistant = new TransformationAssistant();

// As you type SQL...
const suggestions = await assistant.suggestCompletion(
  "SELECT users.*, orders. ",  // Partial SQL
  20,  // Cursor position
  schema  // Available schema
);
// Returns: ["orders.order_id", "orders.amount", "orders.created_at"]

// Auto-fix broken SQL
const fixed = await assistant.fixTransformation(
  originalSql,
  "ERROR: column 'user_id' does not exist",
  schema
);
console.log(fixed.explanation); // What was fixed and why
console.log(fixed.fixed_sql);   // Corrected SQL

// Optimize query
const [optimized, hints] = await assistant.optimizeQuery(sql, schema);
console.log(hints); // ["Add index on users.email", "Filter pushdown applied"]
```

### 3. Conversational Insights (NEW in v3)

```typescript
// Query your data in natural language
const insights = new ConversationalInsights();

// Ask questions
const result = await insights.processQuery(
  "Show me all failed jobs from last night",
  { tenant_id: 'acme', user_id: 'admin' }
);

console.log(result.answer);
// "Found 3 failed jobs in the last 24 hours:
//  - ETL Pipeline: Connection timeout
//  - DQ Checks: Validation failed
//  - Backfill Job: Out of memory"

// Explain failures
const explanation = await insights.explainFailure(
  'job_123',
  'run_456',
  { error: 'Timeout', logs: [...] }
);
// Returns detailed root cause analysis and fix recommendations
```

### 4. Environment Promotion (NEW in v3)

```typescript
// Promote pipeline from dev to staging
const envManager = new EnvironmentManager();

const promotion = await envManager.promotePipeline(
  'user_analytics_pipeline',
  'dev',      // from
  'staging',  // to
  'alice@example.com'
);

if (promotion.status === 'pending_approval') {
  console.log('Waiting for approval...');
  console.log('Diff:', promotion.diff);
  console.log(`Requires ${promotion.approvers_required} approvers`);
}

// Rollback if needed
const rollback = await envManager.rollbackPipeline(
  'user_analytics_pipeline',
  'prod',
  '2.1.0'  // target version
);
```

### 5. Migration Demo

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

### 6. Pipeline Demo

```bash
# Run the Airflow pipeline creation demo
./scripts/demo_pipeline_airflow.sh
```

This demonstrates:
- Pipeline creation from natural language
- Airflow DAG generation
- ETL workflow deployment
- Data quality checks

### 7. Manual Testing

1. **Login** at http://localhost:3000
2. **Create Pipeline** using natural language:
   - *"Extract data from MySQL users table, transform to add analytics columns, load to Snowflake"*
3. **Review Generated Pipeline**:
   - See connectors automatically configured
   - View generated SQL transformations
   - Check data quality rules
4. **Approve & Execute**
5. **Monitor in Real-time**:
   - Live logs streaming
   - Lineage graph updating
   - Metrics collection
6. **Promote to Production**:
   - Review diff
   - Get approvals
   - One-click promotion

---

## 🆕 What's New in v3

### MAIA-Style Pipeline Builder
Transform natural language into production pipelines instantly. No more YAML configuration or manual DAG writing.

```python
# Python SDK example
from forge_ai import Forge

forge = Forge(api_key='your-key')

# Create pipeline from English
pipeline = forge.pipelines.create_from_prompt(
    "Load Salesforce opportunities, join with accounts, " +
    "filter for closed-won deals, aggregate by quarter, " +
    "and load into Snowflake analytics schema"
)

# Pipeline is ready to run!
run = forge.pipelines.execute(pipeline.id)
```

### Intelligent SQL Assistant
Get AI-powered help while writing transformations:

- **Real-time suggestions** as you type
- **Auto-fix errors** with one click  
- **Explain complex queries** in plain English
- **Optimization recommendations** for performance
- **Index suggestions** based on query patterns

### Conversational Analytics
Ask questions about your data pipelines:

- *"Why did the nightly ETL fail?"* → Root cause analysis
- *"Compare last week's runtimes to this week"* → Metric comparison
- *"Show me the lineage for users_clean table"* → Visual lineage
- *"Which jobs use the most tokens?"* → Cost analysis

### DevOps Workflows
Professional deployment management:

- **Version Control**: Semantic versioning (1.2.3)
- **Environment Promotion**: dev → staging → prod
- **Approval Gates**: Policy-based reviews
- **Rollback**: One-click return to previous version
- **Change Tracking**: Auto-generated changelogs

---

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
