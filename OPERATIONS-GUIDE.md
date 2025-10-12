# 🚀 FORGE v3 - Complete Operations Guide

## ✅ What You Just Accomplished

Your FORGE v3 platform successfully executed these AI-powered operations:

### 1. **Natural Language Pipeline** 🤖
- **Input:** "Extract user data from MySQL, calculate email domain statistics..."
- **Output:** Fully functional ETL pipeline
- **Result:** Created `email_domain_stats` table with aggregated data
- **AI Features Used:**
  - Natural language understanding
  - Automatic source detection (MySQL)
  - Smart transformation logic
  - Target schema generation (PostgreSQL)

### 2. **Conversational Data Queries** 💬
- Queried data using plain English
- AI translated to SQL automatically
- Retrieved users, products, statistics
- **Examples:**
  - "Show me all users from example.com"
  - "What are the top 3 most expensive products?"

### 3. **Intelligent Data Migration** 🔄
- Migrated products from MySQL → PostgreSQL
- AI automatically enriched data:
  - Added price tiers (Premium/Mid-Range/Budget)
  - Calculated stock status (In Stock/Low Stock)
- **Result:** 5 products migrated with AI-enhanced metadata

---

## 🎯 All Available Operations

### **Category 1: Natural Language Pipelines**

#### Run Pre-built Demos:
```bash
cd /Users/sarish/Downloads/Forge-AI

# Demo 1: AI Pipeline Builder
./demo-pipeline.sh

# Demo 2: Conversational Queries
./demo-query-ai.sh

# Demo 3: Smart Data Migration
./demo-migration.sh
```

#### Create Custom Pipeline:
```bash
# Template for any data pipeline
docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF
INSERT INTO jobs (id, name, type, prompt, status, "projectId", "tenantId", "userId")
SELECT 
  'custom-job-$(date +%s)',
  'Your Pipeline Name',
  'PIPELINE_CREATE_OR_EDIT',
  'YOUR NATURAL LANGUAGE PROMPT HERE',
  'Pending',
  'demo-project',
  id as tenant_id,
  (SELECT id FROM users LIMIT 1)
FROM tenants LIMIT 1;
EOF
```

---

### **Category 2: Data Operations**

#### Query Any Database:
```bash
# PostgreSQL (Main DB)
docker-compose exec postgres psql -U postgres -d forge_ai

# MySQL (Demo Data)
docker-compose exec mysql mysql -u demo_user -pdemo_pass demo_db

# MongoDB (Document Store)
docker-compose exec mongo mongosh -u root -p root

# Redis (Cache)
docker-compose exec redis redis-cli
```

#### View Your Data:
```bash
# All tenants
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "SELECT * FROM tenants;"

# All users
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "SELECT * FROM users;"

# All projects
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "SELECT * FROM projects;"

# All jobs
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "SELECT * FROM jobs;"

# Email domain stats (from Pipeline demo)
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "SELECT * FROM email_domain_stats;"

# Products analytics (from Migration demo)
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "SELECT * FROM products_analytics;"
```

---

### **Category 3: AI Agent Operations**

#### Check AI Agent Status:
```bash
docker-compose logs -f agent
```

#### View AI Processing:
```bash
# Check recent AI operations
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT 
    id,
    name,
    type,
    status,
    LEFT(prompt, 50) as prompt_preview
  FROM jobs
  ORDER BY \"createdAt\" DESC
  LIMIT 10;
"
```

---

### **Category 4: Monitoring & Observability**

#### View Metrics:
```bash
# API metrics
curl http://localhost:8000/metrics

# Prometheus queries
open http://localhost:9090
```

#### View Dashboards:
```bash
# Grafana (admin/admin)
open http://localhost:3003

# Temporal Workflows
open http://localhost:8080

# Jaeger Tracing
open http://localhost:16686
```

#### Real-time Logs:
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f agent
docker-compose logs -f workers
docker-compose logs -f orchestrator
```

---

### **Category 5: Object Storage Operations**

#### MinIO Operations:
```bash
# Access MinIO Console
open http://localhost:9001
# Login: minioadmin / minioadmin

# CLI Operations
docker-compose exec minio mc ls myminio/forge-artifacts/

# Upload a file
echo "Test data" > /tmp/test.txt
docker cp /tmp/test.txt forge-ai-minio-1:/tmp/
docker-compose exec minio mc cp /tmp/test.txt myminio/forge-artifacts/
```

---

### **Category 6: Workflow Orchestration**

#### View Temporal Workflows:
```bash
open http://localhost:8080
```

#### Check Worker Status:
```bash
docker-compose logs -f workers
docker-compose logs -f orchestrator
```

---

## 🎨 Example Use Cases

### Use Case 1: Daily Sales Report
```bash
# Create a job that runs daily
docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF
INSERT INTO jobs (id, name, type, prompt, status, "projectId", "tenantId", "userId")
SELECT 
  'sales-report-$(date +%s)',
  'Daily Sales Report',
  'PIPELINE_CREATE_OR_EDIT',
  'Extract all orders from MySQL from the last 24 hours, calculate total revenue by category, and send summary email',
  'Pending',
  'demo-project',
  id,
  (SELECT id FROM users LIMIT 1)
FROM tenants LIMIT 1;
EOF
```

### Use Case 2: Data Quality Check
```bash
# Create a DQ check job
docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF
INSERT INTO jobs (id, name, type, prompt, status, "projectId", "tenantId", "userId")
SELECT 
  'dq-check-$(date +%s)',
  'Email Validation Check',
  'DQ_CHECKS',
  'Check all user emails in MySQL demo_db.users table for valid format and flag any duplicates',
  'Pending',
  'demo-project',
  id,
  (SELECT id FROM users LIMIT 1)
FROM tenants LIMIT 1;
EOF
```

### Use Case 3: Backfill Historical Data
```bash
# Create a backfill job
docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF
INSERT INTO jobs (id, name, type, prompt, status, "projectId", "tenantId", "userId")
SELECT 
  'backfill-$(date +%s)',
  'Historical Order Backfill',
  'BACKFILL_CHUNKED',
  'Backfill all historical orders from MySQL into PostgreSQL analytics schema in chunks of 1000 rows',
  'Pending',
  'demo-project',
  id,
  (SELECT id FROM users LIMIT 1)
FROM tenants LIMIT 1;
EOF
```

---

## 📊 View Results

### Check Job Status:
```bash
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT 
    name,
    type,
    status,
    \"createdAt\"
  FROM jobs
  ORDER BY \"createdAt\" DESC;
"
```

### Check Pipeline Outputs:
```bash
# Email domain statistics
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT * FROM email_domain_stats;
"

# Product analytics
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT * FROM products_analytics;
"
```

---

## 🎯 Quick Command Reference

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View all running services
docker-compose ps

# Restart a service
docker-compose restart api

# View logs
docker-compose logs -f [service-name]

# Execute SQL
docker-compose exec postgres psql -U postgres -d forge_ai

# Access MySQL
docker-compose exec mysql mysql -u demo_user -pdemo_pass demo_db

# Access Redis
docker-compose exec redis redis-cli

# Access MongoDB
docker-compose exec mongo mongosh -u root -p root
```

---

## 🌐 Web Interfaces

| Service | URL | Credentials |
|---------|-----|-------------|
| Web UI | http://localhost:3000 | N/A |
| API Docs | http://localhost:8000/docs | N/A |
| Temporal | http://localhost:8080 | N/A |
| Grafana | http://localhost:3003 | admin/admin |
| Prometheus | http://localhost:9090 | N/A |
| Jaeger | http://localhost:16686 | N/A |
| MinIO | http://localhost:9001 | minioadmin/minioadmin |

---

## 💡 Pro Tips

1. **Monitor in Real-time:**
   ```bash
   docker-compose logs -f api agent workers
   ```

2. **Check Database Growth:**
   ```bash
   docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
     SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename))
     FROM pg_tables
     WHERE schemaname = 'public'
     ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
   "
   ```

3. **Export Results:**
   ```bash
   docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
     COPY email_domain_stats TO STDOUT CSV HEADER;
   " > results.csv
   ```

---

## 🎉 Summary

Your FORGE v3 platform is fully operational with:
- ✅ Natural language to pipeline conversion
- ✅ AI-powered data transformations
- ✅ Conversational data queries
- ✅ Intelligent data migration
- ✅ Real-time monitoring
- ✅ Complete observability

**You're ready to build production data pipelines with AI!** 🚀

