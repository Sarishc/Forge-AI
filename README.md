<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg" />
  <img src="docs/assets/banner-light.svg" width="100%" alt="Forge AI: plan, approve and run data jobs with an AI agent. Open source prototype. Architecture: Next.js console, Fastify API with JWT, OIDC, SAML and role checks, a planner, executor and verifier agent, Temporal and BullMQ workers, and a Prisma PostgreSQL data model with 16 models." />
</picture>

**Forge turns a plain-English data-engineering request ("copy yesterday's orders from Postgres to Snowflake") into a validated task plan that an operator approves before it runs.**

| | |
| :-- | :-- |
| **Status** | Open-source **prototype scaffold**. The agent service, auth and jobs API are implemented; 15 of 34 API handlers and all data connectors are stubs. No automated tests |
| **Stack** | TypeScript · Fastify · Next.js · Prisma · PostgreSQL · Temporal · BullMQ · Redis · Python · FastAPI · OpenAI API · pnpm + Turborepo |
| **Docs** | [Full guide (previous README)](docs/reference/full-guide.md) · [Operations guide](OPERATIONS-GUIDE.md) · [Web UI guide](WEB-UI-GUIDE.md) |

## The problem

Data teams spend much of their time on repetitive pipeline work: move a table, add a transformation, promote a job from dev to prod. An LLM can draft that work, but nobody should let a model run DDL against production unchecked. Forge's design keeps the model in the planning seat. A rule-based verifier and a human approval sit between the plan and execution.

## What is implemented

| Part | What it does | Code |
| :-- | :-- | :-- |
| **Agent service** (Python, FastAPI) | `POST /plan` turns a prompt into a structured `TaskPlan` with an LLM (`planner.py`). `verifier.py` checks its structure and actions against policy. `executor.py` runs it with cancellation. The modules for natural-language pipeline building, SQL transformation help and conversational insights all call the same LLM client | [`apps/agent/src/forge_agent/`](apps/agent/src/forge_agent) |
| **API** (Fastify) | JWT access + refresh tokens and `authorize(roles)` guards; tenant and job routes on Prisma. The OIDC callback and SAML ACS endpoints return 501, and the project routes return placeholders | [`apps/api/src/`](apps/api/src) |
| **Data model** | 16 Prisma models: tenants, users, projects, credentials, connectors, jobs, runs, approvals, policies, audit log, lineage, quotas, plugins… | [`db/prisma/schema.prisma`](db/prisma/schema.prisma) |
| **Orchestrator** | Temporal worker with a `jobExecutionWorkflow` (validate → execute → notify). The API does not start this workflow yet | [`apps/orchestrator/src/`](apps/orchestrator/src) |
| **Workers** | BullMQ workers for connector execution | [`apps/workers/src/`](apps/workers/src) |
| **Console** | Next.js app with app and marketing route groups | [`apps/web/`](apps/web) |
| **Local stack** | Docker Compose with PostgreSQL, Redis, MinIO, Temporal, Airflow, Marquez, Kafka/Debezium, Prometheus, Grafana and Jaeger | [`docker-compose.yml`](docker-compose.yml) |

## Architecture

```mermaid
flowchart LR
  WEB["Next.js console"] --> API["Fastify API<br/>JWT · roles<br/>(OIDC/SAML stubbed)"]
  API --> DB[("PostgreSQL<br/>Prisma · 16 models")]
  API --> AG["Agent service (FastAPI)"]
  AG --> PL["Planner<br/>LLM → TaskPlan"] --> VF["Verifier<br/>structure · policy"] --> AP{"Human approval"}
  AP --> EX["Executor"]
  EX -.->|not wired yet| T["Temporal workflow<br/>validate → execute → notify"]
  T --> W["BullMQ workers"] --> C["Connectors<br/>Postgres · Snowflake · Databricks · Airflow …"]
```

## Engineering decisions

| Decision | Why | Trade-off |
| :-- | :-- | :-- |
| Plan → verify → approve → execute | The model proposes and never acts directly; a deterministic verifier and a human gate sit in front of execution | Slower than letting the agent act |
| Temporal for job execution | Retries, timeouts and resumable state for long-running data jobs | One more service to run |
| Python agent, TypeScript platform | Python for the LLM and data tooling; TypeScript for the API and UI | Two runtimes and two build systems |
| Connector registry with declared capabilities (`query`, `ddl`, `dml`, `schema`) | Plans can be checked against what a connector is allowed to do | The capability model is only as strict as each connector |

## Quick start

Prerequisites: Node 18+, pnpm 8+, Docker, and an OpenAI API key.

```bash
git clone https://github.com/Sarishc/Forge-AI.git && cd Forge-AI
cp env.example .env                  # set OPENAI_API_KEY, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET
pnpm install
docker compose up -d postgres redis temporal minio
pnpm db:generate && pnpm db:migrate:dev && pnpm db:seed
pnpm dev                             # API, web, orchestrator, workers
```

The full stack (`docker compose up`) starts about 20 containers; start only the services you need.

### Configuration

Every variable is in [`env.example`](env.example). The essentials:

| Variable | Purpose |
| :-- | :-- |
| `DATABASE_URL`, `REDIS_URL` | PostgreSQL and Redis |
| `OPENAI_API_KEY`, `FORGE_MODEL_LIGHT`, `FORGE_MODEL_HEAVY` | Planner models |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Token signing. Generate with `openssl rand -base64 48` |
| `TEMPORAL_ADDRESS`, `TEMPORAL_NAMESPACE` | Orchestrator |
| `OIDC_*`, `SAML_*` | Optional SSO |
| `MOCK_SNOWFLAKE`, `MOCK_DATABRICKS` | Use mock warehouses locally |

## API

Platform API under `/v1` (Fastify):

| Area | Routes | State |
| :-- | :-- | :-- |
| Auth | `/v1/auth/login`, `/refresh`, `/logout`, OIDC callback, SAML ACS | Implemented |
| Tenants, projects, jobs | `/v1/tenants`, `/v1/projects`, `/v1/jobs` | Implemented on Prisma (projects partly) |
| Approvals, policies, runs, audit, lineage, memory, notifications, plugins | `/v1/approvals/:id/approve` and others | **Stubs** returning empty data |

Agent service (FastAPI): `POST /plan`, `POST /execute`, `GET /executions/{id}`, `POST /executions/{id}/cancel`, `GET /health`.

## Testing

There are no automated tests yet. [CI](.github/workflows/ci.yml) runs install, lint, type-check, the (empty) test step and a Docker Compose configuration check on every pull request. Tests are the next piece of work, starting with the verifier, which is pure and deterministic.

## Security considerations

- Role checks guard mutating routes (`Owner`, `Admin`, `Operator`), but the approval handler does not yet persist decisions, so **the approval gate is not enforced end to end**.
- Connector credentials are modelled in Prisma; production use needs encryption at rest or a secret manager (`VAULT_*` and `AWS_SECRETS_MANAGER_REGION` are reserved in `env.example`).
- Keep `.env` out of git; only `env.example`, with empty values, is committed.

## Known limitations

- 15 of the 34 API handlers return placeholder data, including approvals, policies, runs, audit, lineage and notifications.
- The data connectors (Postgres, MySQL, MongoDB, Supabase, Airflow, Snowflake, Databricks, Debezium, Airbyte) declare capabilities, but their `test_connection` and execution methods are placeholders.
- No automated tests.
- Not deployed.
