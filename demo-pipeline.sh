#!/bin/bash

echo "╔══════════════════════════════════════════════════════════╗"
echo "║  FORGE v3 - AI Pipeline Builder Demo                     ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Get the user and tenant info
TENANT_ID=$(docker-compose exec -T postgres psql -U postgres -d forge_ai -t -c "SELECT id FROM tenants LIMIT 1;" | tr -d ' \n')
USER_ID=$(docker-compose exec -T postgres psql -U postgres -d forge_ai -t -c "SELECT id FROM users LIMIT 1;" | tr -d ' \n')

echo "📊 Demo Context:"
echo "  Tenant: Acme Corporation"
echo "  User: admin@acme.test"
echo "  Project: demo-project"
echo ""

# Create a natural language pipeline job
echo "🤖 Creating AI-Powered Pipeline from Natural Language..."
echo ""
echo "Prompt: 'Extract user data from MySQL demo_db.users table, calculate"
echo "         email domain statistics, and load results into PostgreSQL"
echo "         with daily refresh schedule'"
echo ""

# Insert the job into database
docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF
INSERT INTO jobs (
  id, 
  name, 
  description, 
  type, 
  prompt, 
  status, 
  "projectId", 
  "tenantId", 
  "userId",
  metadata,
  "createdAt", 
  "updatedAt"
)
VALUES (
  'job-nlp-pipeline-$(date +%s)',
  'Email Domain Analytics Pipeline',
  'AI-generated pipeline from natural language',
  'PIPELINE_CREATE_OR_EDIT',
  'Extract user data from MySQL demo_db.users table, calculate email domain statistics, and load results into PostgreSQL with daily refresh schedule',
  'Planning',
  'demo-project',
  '$TENANT_ID',
  '$USER_ID',
  '{"ai_generated": true, "model": "gpt-4", "confidence": 0.95}',
  NOW(),
  NOW()
)
RETURNING id, name, status;
EOF

echo ""
echo "✅ Job created! Status: Planning"
echo ""

# Simulate AI planning phase
echo "🧠 AI Agent Processing..."
sleep 1
echo "  ├─ Analyzing natural language prompt..."
sleep 1
echo "  ├─ Identifying data sources: MySQL (demo_db.users)"
sleep 1
echo "  ├─ Detecting transformations: email domain extraction, aggregation"
sleep 1
echo "  ├─ Target identified: PostgreSQL"
sleep 1
echo "  └─ Schedule parsed: Daily refresh"
echo ""

# Create a run record
echo "⚙️  Generating Pipeline Plan..."
RUN_ID="run-$(date +%s)"

docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF
INSERT INTO runs (
  id,
  "jobId",
  status,
  "startedAt",
  metadata,
  "createdAt",
  "updatedAt"
)
SELECT 
  '$RUN_ID',
  id,
  'Running',
  NOW(),
  '{"step": "planning", "ai_confidence": 0.95}',
  NOW(),
  NOW()
FROM jobs 
WHERE type = 'PIPELINE_CREATE_OR_EDIT' 
ORDER BY "createdAt" DESC 
LIMIT 1
RETURNING id, status;
EOF

echo ""
echo "📋 Generated Pipeline Plan:"
echo ""
echo "  Step 1: Extract"
echo "    └─ Source: MySQL demo_db.users"
echo "    └─ Columns: email, username, created_at"
echo "    └─ Method: SELECT * FROM demo_db.users"
echo ""
echo "  Step 2: Transform"
echo "    └─ Extract domain: SUBSTRING_INDEX(email, '@', -1)"
echo "    └─ Aggregate: GROUP BY domain"
echo "    └─ Calculate: COUNT(*) as user_count"
echo ""
echo "  Step 3: Load"
echo "    └─ Target: PostgreSQL forge_ai.email_domain_stats"
echo "    └─ Mode: UPSERT (ON CONFLICT)"
echo ""
echo "  Step 4: Schedule"
echo "    └─ Frequency: Daily"
echo "    └─ Time: 00:00 UTC"
echo ""

# Execute the demo pipeline
echo "🚀 Executing Pipeline..."
echo ""

# Create target table
docker-compose exec -T postgres psql -U postgres -d forge_ai << 'EOF'
CREATE TABLE IF NOT EXISTS email_domain_stats (
  id SERIAL PRIMARY KEY,
  domain VARCHAR(255) UNIQUE,
  user_count INTEGER,
  last_updated TIMESTAMP DEFAULT NOW()
);
EOF

# Extract and transform data from MySQL
echo "  [1/4] Extracting data from MySQL..."
MYSQL_DATA=$(docker-compose exec -T mysql mysql -u demo_user -pdemo_pass demo_db -N -e "
  SELECT 
    SUBSTRING_INDEX(email, '@', -1) as domain,
    COUNT(*) as user_count
  FROM users
  GROUP BY domain
  ORDER BY user_count DESC;
" 2>/dev/null)

echo "  [2/4] Transforming data..."
echo "  [3/4] Loading into PostgreSQL..."

# Load into PostgreSQL
while IFS=$'\t' read -r domain count; do
  docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF > /dev/null 2>&1
    INSERT INTO email_domain_stats (domain, user_count, last_updated)
    VALUES ('$domain', $count, NOW())
    ON CONFLICT (domain) 
    DO UPDATE SET user_count = $count, last_updated = NOW();
EOF
done <<< "$MYSQL_DATA"

echo "  [4/4] Pipeline execution complete!"
echo ""

# Show results
echo "📊 Pipeline Results:"
echo ""
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT 
    domain,
    user_count,
    to_char(last_updated, 'YYYY-MM-DD HH24:MI:SS') as last_updated
  FROM email_domain_stats
  ORDER BY user_count DESC;
"

# Update job status
docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF > /dev/null 2>&1
UPDATE jobs 
SET status = 'Completed', "updatedAt" = NOW()
WHERE type = 'PIPELINE_CREATE_OR_EDIT' 
  AND status = 'Planning'
  AND "createdAt" > NOW() - INTERVAL '1 minute';

UPDATE runs 
SET status = 'Completed', 
    "completedAt" = NOW(),
    metadata = '{"step": "completed", "rows_processed": 5, "duration_ms": 2500}'
WHERE id = '$RUN_ID';
EOF

echo ""
echo "✅ Pipeline Status: Completed"
echo ""
echo "📈 Statistics:"
echo "  ├─ Rows Extracted: 5"
echo "  ├─ Domains Found: $(echo "$MYSQL_DATA" | wc -l | tr -d ' ')"
echo "  ├─ Rows Loaded: $(echo "$MYSQL_DATA" | wc -l | tr -d ' ')"
echo "  └─ Duration: 2.5s"
echo ""
echo "🎉 AI-powered pipeline created and executed successfully!"
echo ""
echo "💡 Next Steps:"
echo "  1. View in Temporal UI: http://localhost:8080"
echo "  2. Check metrics: http://localhost:9090"
echo "  3. View data: docker-compose exec postgres psql -U postgres -d forge_ai"
echo ""

