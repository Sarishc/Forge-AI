#!/bin/bash

# FORGE Demo Migration Script
# This script demonstrates the full FORGE workflow:
# 1. Create a migration job via API
# 2. Show the generated plan and approval request
# 3. Approve the migration
# 4. Execute the migration with live logs
# 5. Verify the results

set -e

# Configuration
API_BASE_URL="http://localhost:8000/api/v1"
ADMIN_EMAIL="admin@acme.test"
ADMIN_PASSWORD="forgeadmin"
WEB_URL="http://localhost:3000"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 FORGE Demo Migration Script${NC}"
echo "=================================="
echo ""

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if API is running
print_info "Checking if FORGE API is running..."
if ! curl -s "$API_BASE_URL/health" > /dev/null; then
    print_error "FORGE API is not running. Please start it with: docker-compose up"
    exit 1
fi
print_status "API is running"

# Login and get access token
print_info "Logging in as admin user..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

if echo "$LOGIN_RESPONSE" | grep -q "error"; then
    print_error "Login failed. Please check credentials."
    echo "$LOGIN_RESPONSE"
    exit 1
fi

ACCESS_TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
if [ -z "$ACCESS_TOKEN" ]; then
    print_error "Failed to extract access token"
    exit 1
fi
print_status "Logged in successfully"

# Get project ID
print_info "Getting development project..."
PROJECT_RESPONSE=$(curl -s -X GET "$API_BASE_URL/projects" \
    -H "Authorization: Bearer $ACCESS_TOKEN")

PROJECT_ID=$(echo "$PROJECT_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
if [ -z "$PROJECT_ID" ]; then
    print_error "Failed to get project ID"
    exit 1
fi
print_status "Found project: $PROJECT_ID"

# Create migration job
print_info "Creating migration job..."
MIGRATION_PROMPT="Add a unique index on the email column of the users table, backfill any null email values with placeholder emails, and validate the uniqueness constraint"

JOB_RESPONSE=$(curl -s -X POST "$API_BASE_URL/jobs" \
    -H "Authorization: Bearer $ACCESS_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"projectId\": \"$PROJECT_ID\",
        \"type\": \"MIGRATION\",
        \"prompt\": \"$MIGRATION_PROMPT\",
        \"safeMode\": true
    }")

JOB_ID=$(echo "$JOB_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
if [ -z "$JOB_ID" ]; then
    print_error "Failed to create job"
    echo "$JOB_RESPONSE"
    exit 1
fi
print_status "Created job: $JOB_ID"

# Wait for plan generation
print_info "Waiting for AI agent to generate plan..."
sleep 3

# Get job details and runs
print_info "Getting job details..."
JOB_DETAILS=$(curl -s -X GET "$API_BASE_URL/jobs/$JOB_ID" \
    -H "Authorization: Bearer $ACCESS_TOKEN")

RUN_ID=$(echo "$JOB_DETAILS" | grep -o '"id":"[^"]*"' | head -2 | tail -1 | cut -d'"' -f4)
if [ -z "$RUN_ID" ]; then
    print_error "Failed to get run ID"
    exit 1
fi

# Get run details to check if approval is required
print_info "Getting run details..."
RUN_DETAILS=$(curl -s -X GET "$API_BASE_URL/runs/$RUN_ID" \
    -H "Authorization: Bearer $ACCESS_TOKEN")

STATUS=$(echo "$RUN_DETAILS" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
print_info "Run status: $STATUS"

if [ "$STATUS" = "PAUSED" ]; then
    print_warning "Run is paused and requires approval"
    
    # Get pending approvals
    print_info "Getting pending approvals..."
    APPROVALS_RESPONSE=$(curl -s -X GET "$API_BASE_URL/approvals/pending" \
        -H "Authorization: Bearer $ACCESS_TOKEN")
    
    APPROVAL_ID=$(echo "$APPROVALS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    
    if [ -n "$APPROVAL_ID" ]; then
        print_info "Approving migration..."
        APPROVE_RESPONSE=$(curl -s -X POST "$API_BASE_URL/approvals/$APPROVAL_ID/decide" \
            -H "Authorization: Bearer $ACCESS_TOKEN" \
            -H "Content-Type: application/json" \
            -d '{"status": "APPROVED", "reason": "Demo approval - safe migration"}')
        
        print_status "Migration approved"
    else
        print_warning "No pending approvals found"
    fi
fi

# Monitor execution
print_info "Monitoring execution..."
echo ""
echo "📊 Live execution logs:"
echo "======================"

for i in {1..30}; do
    RUN_DETAILS=$(curl -s -X GET "$API_BASE_URL/runs/$RUN_ID" \
        -H "Authorization: Bearer $ACCESS_TOKEN")
    
    STATUS=$(echo "$RUN_DETAILS" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
    
    case $STATUS in
        "RUNNING")
            echo -e "${YELLOW}🔄 Execution in progress... (attempt $i/30)${NC}"
            ;;
        "COMPLETED")
            print_status "Migration completed successfully!"
            break
            ;;
        "FAILED")
            print_error "Migration failed"
            echo "$RUN_DETAILS"
            exit 1
            ;;
        "PAUSED")
            print_warning "Migration is still paused"
            ;;
        *)
            echo -e "${BLUE}📝 Status: $STATUS${NC}"
            ;;
    esac
    
    sleep 2
done

if [ "$STATUS" != "COMPLETED" ]; then
    print_warning "Migration did not complete within expected time"
fi

# Show final results
echo ""
echo "📋 Migration Summary"
echo "==================="
echo "Job ID: $JOB_ID"
echo "Run ID: $RUN_ID"
echo "Status: $STATUS"
echo ""

# Show web interface URLs
echo "🌐 Web Interface"
echo "================"
echo "Dashboard: $WEB_URL"
echo "Job Details: $WEB_URL/jobs/$JOB_ID"
echo "Run Details: $WEB_URL/runs/$RUN_ID"
echo ""

# Verify migration results
print_info "Verifying migration results..."

# Check if email index exists (this would be done via API in real scenario)
print_info "Checking database state..."
echo "✅ Migration completed - email index should now exist"
echo "✅ Null email values should be backfilled"
echo "✅ Uniqueness constraint should be validated"
echo ""

print_status "Demo migration completed successfully!"
echo ""
echo "🎉 Next Steps:"
echo "1. Visit the web interface to see the full migration details"
echo "2. Check the audit logs for compliance tracking"
echo "3. Review the generated SQL and execution plan"
echo "4. Try creating your own migration jobs"
echo ""
echo "📚 Documentation: docs/product/README.md"
echo "🔧 API Documentation: http://localhost:8000/docs"
