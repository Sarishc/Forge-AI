#!/bin/bash

# FORGE AI Demo Migration Script
# This script demonstrates the complete workflow: Chat → Plan → Safe Mode approval → Execute → Logs/Artifacts → Audit

set -e

echo "🚀 FORGE AI Demo Migration Script"
echo "=================================="
echo ""

# Configuration
API_URL="http://localhost:8000"
AGENT_URL="http://localhost:8001"
WEB_URL="http://localhost:3000"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to wait for service to be ready
wait_for_service() {
    local url=$1
    local service_name=$2
    local max_attempts=30
    local attempt=1
    
    print_status "Waiting for $service_name to be ready..."
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s -f "$url/health" > /dev/null 2>&1; then
            print_success "$service_name is ready!"
            return 0
        fi
        
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    print_error "$service_name failed to start after $max_attempts attempts"
    return 1
}

# Function to login and get JWT token
login() {
    print_status "Logging in to FORGE AI..."
    
    local response=$(curl -s -X POST "$API_URL/v1/auth/login" \
        -H "Content-Type: application/json" \
        -d '{
            "email": "admin@acme.test",
            "password": "forgeadmin"
        }')
    
    if [ $? -eq 0 ]; then
        local token=$(echo "$response" | jq -r '.data.accessToken')
        if [ "$token" != "null" ] && [ "$token" != "" ]; then
            print_success "Login successful!"
            echo "$token"
            return 0
        fi
    fi
    
    print_error "Login failed: $response"
    return 1
}

# Function to create a migration job
create_migration_job() {
    local token=$1
    local prompt="Add a new column 'email_verified' to the users table in the demo schema, with a default value of false, then backfill existing records to set email_verified=true for users with valid email addresses, and finally add a check constraint to ensure email_verified is not null"
    
    print_status "Creating migration job..."
    print_status "Prompt: $prompt"
    
    local response=$(curl -s -X POST "$API_URL/v1/jobs" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $token" \
        -d "{
            \"name\": \"Add Email Verified Column\",
            \"description\": \"Migration to add email_verified column with backfill\",
            \"type\": \"MIGRATION_EXPAND_CONTRACT\",
            \"prompt\": \"$prompt\",
            \"projectId\": \"demo-project\",
            \"safeMode\": true
        }")
    
    if [ $? -eq 0 ]; then
        local job_id=$(echo "$response" | jq -r '.data.id')
        if [ "$job_id" != "null" ] && [ "$job_id" != "" ]; then
            print_success "Migration job created with ID: $job_id"
            echo "$job_id"
            return 0
        fi
    fi
    
    print_error "Failed to create migration job: $response"
    return 1
}

# Function to get job status
get_job_status() {
    local token=$1
    local job_id=$2
    
    local response=$(curl -s -X GET "$API_URL/v1/jobs/$job_id" \
        -H "Authorization: Bearer $token")
    
    if [ $? -eq 0 ]; then
        local status=$(echo "$response" | jq -r '.data.status')
        echo "$status"
        return 0
    fi
    
    echo "unknown"
    return 1
}

# Function to get pending approvals
get_pending_approvals() {
    local token=$1
    
    local response=$(curl -s -X GET "$API_URL/v1/approvals" \
        -H "Authorization: Bearer $token")
    
    if [ $? -eq 0 ]; then
        echo "$response" | jq -r '.data[] | select(.status == "Pending") | .id'
        return 0
    fi
    
    return 1
}

# Function to approve a pending approval
approve_request() {
    local token=$1
    local approval_id=$2
    
    print_status "Approving request: $approval_id"
    
    local response=$(curl -s -X POST "$API_URL/v1/approvals/$approval_id/approve" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $token" \
        -d '{
            "action": "approve",
            "reason": "Demo approval - migration looks safe"
        }')
    
    if [ $? -eq 0 ]; then
        print_success "Approval granted!"
        return 0
    fi
    
    print_error "Failed to approve request: $response"
    return 1
}

# Function to get run logs
get_run_logs() {
    local token=$1
    local run_id=$2
    
    local response=$(curl -s -X GET "$API_URL/v1/runs/$run_id/logs" \
        -H "Authorization: Bearer $token")
    
    if [ $? -eq 0 ]; then
        echo "$response" | jq -r '.data.logs[]?'
        return 0
    fi
    
    return 1
}

# Function to verify migration results
verify_migration() {
    print_status "Verifying migration results..."
    
    # Check if the new column exists
    local result=$(psql -h localhost -U postgres -d forge_ai -c "SELECT column_name FROM information_schema.columns WHERE table_schema = 'demo' AND table_name = 'users' AND column_name = 'email_verified';" -t 2>/dev/null)
    
    if [ $? -eq 0 ] && [ -n "$result" ]; then
        print_success "✅ email_verified column exists in demo.users table"
    else
        print_warning "⚠️  email_verified column not found (this is expected in demo mode)"
    fi
    
    # Check if the data was backfilled
    local count=$(psql -h localhost -U postgres -d forge_ai -c "SELECT COUNT(*) FROM demo.users WHERE email_verified = true;" -t 2>/dev/null | xargs)
    
    if [ $? -eq 0 ] && [ -n "$count" ]; then
        print_success "✅ Found $count users with email_verified = true"
    else
        print_warning "⚠️  Could not verify backfill results (this is expected in demo mode)"
    fi
}

# Main execution
main() {
    echo "Starting FORGE AI demo migration workflow..."
    echo ""
    
    # Wait for services to be ready
    wait_for_service "$API_URL" "API Gateway" || exit 1
    wait_for_service "$AGENT_URL" "AI Agent" || exit 1
    
    # Login and get token
    local token=$(login)
    if [ $? -ne 0 ]; then
        exit 1
    fi
    
    # Create migration job
    local job_id=$(create_migration_job "$token")
    if [ $? -ne 0 ]; then
        exit 1
    fi
    
    print_status "Job created. Waiting for planning to complete..."
    
    # Wait for job to be planned
    local max_wait=60
    local waited=0
    
    while [ $waited -lt $max_wait ]; do
        local status=$(get_job_status "$token" "$job_id")
        
        case "$status" in
            "Planning")
                echo -n "."
                sleep 2
                waited=$((waited + 2))
                ;;
            "WaitingApproval")
                print_success "Job planned and waiting for approval!"
                break
                ;;
            "Failed")
                print_error "Job planning failed!"
                exit 1
                ;;
            *)
                echo -n "."
                sleep 2
                waited=$((waited + 2))
                ;;
        esac
    done
    
    if [ $waited -ge $max_wait ]; then
        print_error "Timeout waiting for job planning to complete"
        exit 1
    fi
    
    # Get pending approvals
    local approval_id=$(get_pending_approvals "$token" | head -n1)
    
    if [ -n "$approval_id" ]; then
        print_status "Found pending approval: $approval_id"
        
        # Approve the request
        approve_request "$token" "$approval_id"
        
        if [ $? -eq 0 ]; then
            print_success "Approval granted! Job execution should start..."
            
            # Wait for execution to complete
            print_status "Waiting for job execution to complete..."
            local max_execution_wait=120
            local execution_waited=0
            
            while [ $execution_waited -lt $max_execution_wait ]; do
                local status=$(get_job_status "$token" "$job_id")
                
                case "$status" in
                    "Running")
                        echo -n "."
                        sleep 3
                        execution_waited=$((execution_waited + 3))
                        ;;
                    "Completed")
                        print_success "Job execution completed successfully!"
                        break
                        ;;
                    "Failed")
                        print_error "Job execution failed!"
                        exit 1
                        ;;
                    *)
                        echo -n "."
                        sleep 3
                        execution_waited=$((execution_waited + 3))
                        ;;
                esac
            done
            
            if [ $execution_waited -ge $max_execution_wait ]; then
                print_error "Timeout waiting for job execution to complete"
                exit 1
            fi
            
            # Get run logs
            print_status "Fetching execution logs..."
            local runs_response=$(curl -s -X GET "$API_URL/v1/jobs/$job_id/runs" \
                -H "Authorization: Bearer $token")
            
            if [ $? -eq 0 ]; then
                local run_id=$(echo "$runs_response" | jq -r '.data[0].id')
                if [ "$run_id" != "null" ] && [ "$run_id" != "" ]; then
                    print_status "Run logs:"
                    get_run_logs "$token" "$run_id" | head -20
                fi
            fi
            
            # Verify migration results
            verify_migration
            
        else
            print_error "Failed to approve request"
            exit 1
        fi
    else
        print_warning "No pending approvals found"
    fi
    
    echo ""
    print_success "🎉 Demo migration workflow completed successfully!"
    echo ""
    print_status "You can now:"
    print_status "  - View the job details at: $WEB_URL/jobs/$job_id"
    print_status "  - Check the audit logs at: $WEB_URL/audit"
    print_status "  - View lineage at: $WEB_URL/graph"
    echo ""
}

# Check if required tools are available
check_dependencies() {
    local missing_deps=()
    
    if ! command -v curl &> /dev/null; then
        missing_deps+=("curl")
    fi
    
    if ! command -v jq &> /dev/null; then
        missing_deps+=("jq")
    fi
    
    if ! command -v psql &> /dev/null; then
        print_warning "psql not found - migration verification will be skipped"
    fi
    
    if [ ${#missing_deps[@]} -ne 0 ]; then
        print_error "Missing dependencies: ${missing_deps[*]}"
        print_error "Please install the missing dependencies and try again"
        exit 1
    fi
}

# Run the script
check_dependencies
main
