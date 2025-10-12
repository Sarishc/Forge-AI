# ⚡ FORGE v3 - Quick Start Card

## 🚀 Start/Stop Platform

```bash
cd /Users/sarish/Downloads/Forge-AI

# Start everything
docker-compose up -d

# Stop everything
docker-compose down

# View status
docker-compose ps
```

---

## 🎯 Run AI Operations (4 Easy Demos)

```bash
# Complete showcase (recommended!)
./demo-complete.sh

# Individual features
./demo-pipeline.sh      # Natural language → Pipeline
./demo-query-ai.sh      # Conversational queries
./demo-migration.sh     # Smart data migration
```

---

## 🌐 Access Web Interfaces

| Service | URL | Login |
|---------|-----|-------|
| **Web UI** | http://localhost:3000 | - |
| **API Docs** | http://localhost:8000/docs | - |
| **Temporal** | http://localhost:8080 | - |
| **Grafana** | http://localhost:3003 | admin/admin |
| **MinIO** | http://localhost:9001 | minioadmin/minioadmin |
| **Prometheus** | http://localhost:9090 | - |
| **Jaeger** | http://localhost:16686 | - |

---

## 💾 Query Your Data

```bash
# PostgreSQL (main database)
docker-compose exec postgres psql -U postgres -d forge_ai

# MySQL (demo data)
docker-compose exec mysql mysql -u demo_user -pdemo_pass demo_db

# MongoDB
docker-compose exec mongo mongosh -u root -p root

# Redis
docker-compose exec redis redis-cli
```

---

## 📊 View Results

```bash
# Email domain stats (from pipeline demo)
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT * FROM email_domain_stats;
"

# Product analytics (from migration demo)
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT * FROM products_analytics;
"

# Inventory alerts (from complete demo)
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT * FROM inventory_alerts;
"

# All jobs
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT name, type, status FROM jobs;
"
```

---

## 🔍 Monitor & Debug

```bash
# View all service logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f api
docker-compose logs -f agent
docker-compose logs -f workers

# Check service health
curl http://localhost:8000/health

# View metrics
curl http://localhost:8000/metrics
```

---

## 🎨 Create Your Own Pipeline

```bash
# Template: Modify the prompt to create any pipeline
docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF
INSERT INTO jobs (id, name, type, prompt, status, "projectId", "tenantId", "userId")
SELECT 
  'my-custom-job-$(date +%s)',
  'My Custom Pipeline',
  'PIPELINE_CREATE_OR_EDIT',
  'YOUR NATURAL LANGUAGE PROMPT HERE - e.g., Extract data from MySQL users table and calculate statistics',
  'Pending',
  'demo-project',
  id,
  (SELECT id FROM users LIMIT 1)
FROM tenants LIMIT 1;
EOF
```

### Example Prompts:
- *"Extract all orders from the last 7 days and calculate revenue by category"*
- *"Monitor user signups and alert if count drops below 10 per day"*
- *"Migrate customer data from MySQL to PostgreSQL with email validation"*
- *"Calculate product inventory turnover rate and identify slow-moving items"*

---

## 📁 Important Files

- `OPERATIONS-GUIDE.md` - Complete operations guide
- `QUICK-START.md` - This file
- `demo-complete.sh` - Full platform demo
- `demo-pipeline.sh` - Pipeline builder demo
- `demo-query-ai.sh` - Query demo
- `demo-migration.sh` - Migration demo
- `docker-compose.yml` - Service configuration

---

## 🆘 Troubleshooting

```bash
# Restart a service
docker-compose restart api

# Rebuild and restart
docker-compose up -d --build api

# View detailed logs
docker-compose logs --tail=100 api

# Check database connection
docker-compose exec postgres psql -U postgres -d forge_ai -c "SELECT 1;"

# Clear everything and start fresh
docker-compose down -v
docker-compose up -d
```

---

## 💡 Common Tasks

### Upload file to MinIO
```bash
# Access MinIO console
open http://localhost:9001
# Create bucket → Upload files
```

### Create Grafana dashboard
```bash
# Access Grafana
open http://localhost:3003
# Login: admin/admin
# Create → Dashboard
```

### View Temporal workflows
```bash
# Access Temporal UI
open http://localhost:8080
# Browse workflows and executions
```

### Export query results
```bash
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  COPY (SELECT * FROM email_domain_stats) TO STDOUT CSV HEADER;
" > results.csv
```

---

## 🎯 What Can This Platform Do?

✅ **Natural Language Pipelines** - Describe what you want, AI builds it  
✅ **Conversational Queries** - Ask questions in plain English  
✅ **Smart Migrations** - AI-enhanced data movement  
✅ **Auto Monitoring** - Real-time alerts and insights  
✅ **Data Quality** - Automated validation checks  
✅ **Full Observability** - Metrics, logs, traces, lineage  
✅ **Multi-Database** - PostgreSQL, MySQL, MongoDB, Redis  
✅ **Scalable** - Kubernetes-ready, horizontally scalable  

---

## 🚀 You're Ready!

Your FORGE v3 platform is fully operational. Just run:

```bash
./demo-complete.sh
```

Then explore the web interfaces and start building your own pipelines!

---

**Need Help?** Check `OPERATIONS-GUIDE.md` for detailed documentation.

