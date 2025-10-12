# 📱 FORGE v3 - Web UI & Operations Guide

## 🎯 Quick Answer: How to Perform Operations

Your **Web UI at http://localhost:3000** is currently a **landing page**. 

To actually **perform operations** (build pipelines, query data, etc.), you have **4 methods**:

---

## ✅ METHOD 1: Run Demo Scripts (Easiest!)

These scripts demonstrate AI operations on your actual data:

```bash
cd /Users/sarish/Downloads/Forge-AI

# Full showcase - AI pipelines, queries, migration, monitoring
./demo-complete.sh

# Individual features
./demo-pipeline.sh      # Natural language → ETL pipeline
./demo-query-ai.sh      # Ask questions in plain English
./demo-migration.sh     # AI-enhanced data migration
```

**What they do:**
- Take natural language input
- AI generates and executes pipelines
- Show real results from your databases
- Create alerts, analytics, and insights

---

## 🌐 METHOD 2: Use Interactive Web Interfaces

You have **5 management UIs** that are fully functional:

### 1. Temporal UI - Workflow Management
```bash
open http://localhost:8080
```
**Use for:**
- View running workflows
- Monitor pipeline executions
- Check task status
- Debug failed workflows

### 2. Grafana - Dashboards & Monitoring
```bash
open http://localhost:3003
# Login: admin / admin
```
**Use for:**
- Create custom dashboards
- View real-time metrics
- Set up alerts
- Monitor system health

### 3. MinIO - Object Storage
```bash
open http://localhost:9001
# Login: minioadmin / minioadmin
```
**Use for:**
- Upload files
- Create buckets
- Download objects
- Manage storage

### 4. Jaeger - Distributed Tracing
```bash
open http://localhost:16686
```
**Use for:**
- View API traces
- Debug performance
- Analyze request flows
- Find bottlenecks

### 5. Prometheus - Metrics
```bash
open http://localhost:9090
```
**Use for:**
- Query metrics
- Create graphs
- Monitor services
- View time-series data

---

## 💻 METHOD 3: Command Line Database Access

Direct access to all databases (most powerful):

### PostgreSQL (Main Database)
```bash
docker-compose exec postgres psql -U postgres -d forge_ai

# List tables
\dt

# View AI-generated results
SELECT * FROM email_domain_stats;
SELECT * FROM products_analytics;
SELECT * FROM inventory_alerts;

# Exit
\q
```

### MySQL (Demo Data)
```bash
docker-compose exec mysql mysql -u demo_user -pdemo_pass demo_db

# View tables
SHOW TABLES;

# Query data
SELECT * FROM products;
SELECT * FROM users;
SELECT * FROM orders;

# Exit
exit
```

### MongoDB (Document Store)
```bash
docker-compose exec mongo mongosh -u root -p root

# List databases
show dbs

# Use database
use forge_ai

# Query
db.collection.find()

# Exit
exit
```

### Redis (Cache)
```bash
docker-compose exec redis redis-cli

# List keys
KEYS *

# Get value
GET key_name

# Exit
exit
```

---

## 🤖 METHOD 4: Create AI Pipelines with Natural Language

The magic feature of your platform!

### Template:
```bash
docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF
INSERT INTO jobs (id, name, type, prompt, status, "projectId", "tenantId", "userId")
SELECT 
  'my-pipeline-$(date +%s)',
  'My Custom Pipeline Name',
  'PIPELINE_CREATE_OR_EDIT',
  'YOUR NATURAL LANGUAGE DESCRIPTION HERE',
  'Pending',
  'demo-project',
  id,
  (SELECT id FROM users LIMIT 1)
FROM tenants LIMIT 1;
EOF
```

### Example Prompts:

1. **Sales Analysis:**
```
Extract all orders from MySQL from the last 30 days, calculate revenue by category, 
identify top customers, and load results into PostgreSQL analytics schema
```

2. **Inventory Management:**
```
Monitor product stock levels in MySQL, identify items with less than 10 units, 
calculate restock quantities based on 30-day average sales, and create alerts
```

3. **Customer Insights:**
```
Extract user registration data from MySQL, calculate signup trends by email domain, 
identify growth patterns, and create a daily dashboard in PostgreSQL
```

4. **Data Quality:**
```
Scan all user records in MySQL demo_db, validate email formats, check for duplicates, 
flag invalid phone numbers, and generate a data quality report
```

5. **Cross-Database Sync:**
```
Extract customer profiles from MySQL, enrich with order history from PostgreSQL, 
calculate lifetime value, and sync to MongoDB for real-time access
```

---

## 🎨 Real Examples You Can Run NOW

### Example 1: View Pipeline Results
```bash
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT 
    domain,
    user_count,
    last_updated
  FROM email_domain_stats;
"
```

### Example 2: Check Inventory Alerts
```bash
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT 
    product_name,
    current_stock,
    urgency,
    restock_qty as recommended_restock
  FROM inventory_alerts
  ORDER BY urgency;
"
```

### Example 3: Query Products
```bash
docker-compose exec -T mysql mysql -u demo_user -pdemo_pass demo_db -t -e "
  SELECT 
    name,
    category,
    price,
    stock_quantity
  FROM products
  ORDER BY price DESC;
"
```

### Example 4: View All Jobs
```bash
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT 
    name,
    type,
    status,
    LEFT(prompt, 60) as prompt_preview,
    \"createdAt\"
  FROM jobs
  ORDER BY \"createdAt\" DESC;
"
```

### Example 5: Check System Stats
```bash
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT 
    'Tenants' as entity, COUNT(*) as count FROM tenants
  UNION ALL
  SELECT 'Users', COUNT(*) FROM users
  UNION ALL
  SELECT 'Projects', COUNT(*) FROM projects
  UNION ALL
  SELECT 'Credentials', COUNT(*) FROM credentials
  UNION ALL
  SELECT 'Jobs', COUNT(*) FROM jobs;
"
```

---

## 🎮 Interactive Walkthrough

### Step-by-Step Tutorial:

#### 1. Open Management UIs
```bash
# Open all at once
open http://localhost:8080 && \
open http://localhost:3003 && \
open http://localhost:9001

# Temporal: View workflows
# Grafana: Login (admin/admin) → Explore dashboards
# MinIO: Login (minioadmin/minioadmin) → Create bucket
```

#### 2. Query Your Data
```bash
# Enter PostgreSQL
docker-compose exec postgres psql -U postgres -d forge_ai

# List all tables
\dt

# View a table
SELECT * FROM products_analytics;

# Exit
\q
```

#### 3. Run a Complete Demo
```bash
./demo-complete.sh
```

#### 4. Create Your Own Pipeline
```bash
# Modify demo-pipeline.sh with your own prompt
nano demo-pipeline.sh

# Run it
./demo-pipeline.sh
```

---

## 💡 What Operations Can You Perform?

Your FORGE v3 platform supports:

### Data Operations
- ✅ **ETL Pipelines** - Extract, transform, load data
- ✅ **Data Migration** - Move data between systems
- ✅ **Data Quality** - Validate and clean data
- ✅ **Data Enrichment** - Add calculated fields
- ✅ **Data Aggregation** - Calculate statistics

### AI Operations
- ✅ **Natural Language Queries** - Ask questions in English
- ✅ **Auto Pipeline Generation** - Describe what you want
- ✅ **Smart Transformations** - AI adds intelligence
- ✅ **Anomaly Detection** - Find unusual patterns
- ✅ **Predictive Analytics** - Forecast trends

### Monitoring Operations
- ✅ **Real-time Dashboards** - Visual metrics
- ✅ **Alerting** - Get notified of events
- ✅ **Tracing** - Debug performance
- ✅ **Logging** - Track all activities
- ✅ **Data Lineage** - See data flow

### Storage Operations
- ✅ **Object Storage** - Store files in MinIO
- ✅ **Database Queries** - Multi-database support
- ✅ **Cache Management** - Redis operations
- ✅ **Document Store** - MongoDB collections

---

## 🔧 Common Tasks

### Upload a File to Storage
```bash
# 1. Access MinIO console
open http://localhost:9001

# 2. Login: minioadmin / minioadmin
# 3. Click "Create Bucket" → Enter name → Create
# 4. Click bucket → Upload files
```

### Create a Grafana Dashboard
```bash
# 1. Access Grafana
open http://localhost:3003

# 2. Login: admin / admin
# 3. Click + → Dashboard
# 4. Add panel → Configure metrics
# 5. Save dashboard
```

### View Workflow Execution
```bash
# 1. Access Temporal UI
open http://localhost:8080

# 2. Click on "Workflows"
# 3. Filter by status/type
# 4. Click workflow to see details
```

### Export Query Results
```bash
# Export to CSV
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  COPY (SELECT * FROM email_domain_stats) TO STDOUT CSV HEADER;
" > results.csv

echo "Exported to results.csv"
```

### Monitor Service Health
```bash
# Check all services
docker-compose ps

# View logs
docker-compose logs -f api

# Check API health
curl http://localhost:8000/health
```

---

## 📚 Documentation Files

- `WEB-UI-GUIDE.md` - This file (complete Web UI guide)
- `QUICK-START.md` - Quick reference card
- `OPERATIONS-GUIDE.md` - Detailed operations guide
- `README.md` - Project overview
- `QUICK_REFERENCE.md` - Architecture reference

---

## 🆘 Troubleshooting

### Services Not Running
```bash
# Check status
docker-compose ps

# Restart service
docker-compose restart api

# View logs
docker-compose logs --tail=50 api
```

### Database Connection Issues
```bash
# Test PostgreSQL
docker-compose exec postgres psql -U postgres -d forge_ai -c "SELECT 1;"

# Test MySQL
docker-compose exec mysql mysql -u demo_user -pdemo_pass demo_db -e "SELECT 1;"
```

### Web UI Not Loading
```bash
# Check if web service is running
docker-compose ps web

# Restart web service
docker-compose restart web

# View logs
docker-compose logs web
```

### Start Fresh
```bash
# Stop everything
docker-compose down -v

# Start everything
docker-compose up -d

# Wait for services to be healthy
docker-compose ps
```

---

## 🚀 Next Steps

Now that you know how to perform operations, try:

1. **Run all demos:**
   ```bash
   ./demo-complete.sh
   ./demo-pipeline.sh
   ./demo-query-ai.sh
   ./demo-migration.sh
   ```

2. **Explore web interfaces:**
   - Temporal for workflows
   - Grafana for dashboards
   - MinIO for storage

3. **Create custom pipelines:**
   - Use the natural language template
   - Modify existing demos
   - Build your own ETL jobs

4. **Monitor your platform:**
   - Check metrics in Prometheus
   - View traces in Jaeger
   - Create alerts in Grafana

---

## 🎉 Summary

**Your Web UI (http://localhost:3000)** is a landing page, but you have:

✅ **4 Demo Scripts** - AI operations in action  
✅ **5 Management UIs** - Interactive web interfaces  
✅ **4 Databases** - Full command-line access  
✅ **Natural Language** - Create pipelines with plain English  

**Your FORGE v3 platform is fully operational and ready to process data!**

---

## 🔗 Quick Links

| Service | URL | Purpose |
|---------|-----|---------|
| Web UI | http://localhost:3000 | Landing page |
| API Docs | http://localhost:8000/docs | API reference |
| Temporal | http://localhost:8080 | Workflows |
| Grafana | http://localhost:3003 | Dashboards |
| MinIO | http://localhost:9001 | Storage |
| Prometheus | http://localhost:9090 | Metrics |
| Jaeger | http://localhost:16686 | Tracing |

---

**Need help?** Run `cat QUICK-START.md` for a quick reference card!

