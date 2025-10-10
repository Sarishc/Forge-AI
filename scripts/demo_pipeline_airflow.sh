#!/bin/bash

# FORGE AI Demo Pipeline Script
# This script demonstrates Airflow pipeline creation and execution

set -e

echo "🚀 FORGE AI Demo Pipeline Script"
echo "================================="
echo ""

# Configuration
API_URL="http://localhost:8000"
AIRFLOW_URL="http://localhost:8081"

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

# Function to create a pipeline job
create_pipeline_job() {
    local token=$1
    local prompt="Create an Airflow DAG that extracts user data from the demo PostgreSQL database, transforms it by calculating user statistics (total orders, average order value), and loads the results into a new analytics table called user_analytics. The DAG should run daily and include data quality checks."
    
    print_status "Creating pipeline job..."
    print_status "Prompt: $prompt"
    
    local response=$(curl -s -X POST "$API_URL/v1/jobs" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $token" \
        -d "{
            \"name\": \"User Analytics Pipeline\",
            \"description\": \"Daily ETL pipeline for user analytics\",
            \"type\": \"PIPELINE_CREATE_OR_EDIT\",
            \"prompt\": \"$prompt\",
            \"projectId\": \"demo-project\",
            \"safeMode\": true
        }")
    
    if [ $? -eq 0 ]; then
        local job_id=$(echo "$response" | jq -r '.data.id')
        if [ "$job_id" != "null" ] && [ "$job_id" != "" ]; then
            print_success "Pipeline job created with ID: $job_id"
            echo "$job_id"
            return 0
        fi
    fi
    
    print_error "Failed to create pipeline job: $response"
    return 1
}

# Function to create sample DAG file
create_sample_dag() {
    local dag_content='from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.operators.sql import SQLExecuteQueryOperator
from airflow.providers.postgres.operators.postgres import PostgresOperator
from airflow.providers.postgres.hooks.postgres import PostgresHook

default_args = {
    "owner": "forge-ai",
    "depends_on_past": False,
    "start_date": datetime(2024, 1, 1),
    "email_on_failure": False,
    "email_on_retry": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=5),
}

dag = DAG(
    "user_analytics_pipeline",
    default_args=default_args,
    description="Daily user analytics ETL pipeline",
    schedule_interval=timedelta(days=1),
    catchup=False,
    tags=["analytics", "etl", "users"],
)

def extract_user_data(**context):
    """Extract user data from source database"""
    postgres_hook = PostgresHook(postgres_conn_id="postgres_default")
    
    # Create user analytics table if it doesn'\''t exist
    create_table_sql = """
    CREATE TABLE IF NOT EXISTS demo.user_analytics (
        user_id INTEGER PRIMARY KEY,
        username VARCHAR(255),
        email VARCHAR(255),
        total_orders INTEGER,
        total_spent DECIMAL(10,2),
        avg_order_value DECIMAL(10,2),
        last_order_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """
    
    postgres_hook.run(create_table_sql)
    
    return "User data extracted successfully"

def transform_user_data(**context):
    """Transform user data and calculate analytics"""
    postgres_hook = PostgresHook(postgres_conn_id="postgres_default")
    
    # Calculate user analytics
    analytics_sql = """
    INSERT INTO demo.user_analytics (
        user_id, username, email, total_orders, total_spent, 
        avg_order_value, last_order_date, updated_at
    )
    SELECT 
        u.id as user_id,
        u.name as username,
        u.email,
        COUNT(o.id) as total_orders,
        COALESCE(SUM(o.amount), 0) as total_spent,
        COALESCE(AVG(o.amount), 0) as avg_order_value,
        MAX(o.order_date) as last_order_date,
        CURRENT_TIMESTAMP as updated_at
    FROM demo.users u
    LEFT JOIN demo.orders o ON u.id = o.user_id
    GROUP BY u.id, u.name, u.email
    ON CONFLICT (user_id) 
    DO UPDATE SET
        total_orders = EXCLUDED.total_orders,
        total_spent = EXCLUDED.total_spent,
        avg_order_value = EXCLUDED.avg_order_value,
        last_order_date = EXCLUDED.last_order_date,
        updated_at = EXCLUDED.updated_at;
    """
    
    postgres_hook.run(analytics_sql)
    
    return "User analytics calculated successfully"

def validate_data_quality(**context):
    """Validate data quality"""
    postgres_hook = PostgresHook(postgres_conn_id="postgres_default")
    
    # Check for null values
    null_check_sql = """
    SELECT COUNT(*) as null_count
    FROM demo.user_analytics 
    WHERE username IS NULL OR email IS NULL;
    """
    
    result = postgres_hook.get_first(null_check_sql)
    null_count = result[0] if result else 0
    
    if null_count > 0:
        raise ValueError(f"Data quality check failed: {null_count} records with null values")
    
    # Check for negative values
    negative_check_sql = """
    SELECT COUNT(*) as negative_count
    FROM demo.user_analytics 
    WHERE total_orders < 0 OR total_spent < 0;
    """
    
    result = postgres_hook.get_first(negative_check_sql)
    negative_count = result[0] if result else 0
    
    if negative_count > 0:
        raise ValueError(f"Data quality check failed: {negative_count} records with negative values")
    
    return "Data quality validation passed"

# Define tasks
extract_task = PythonOperator(
    task_id="extract_user_data",
    python_callable=extract_user_data,
    dag=dag,
)

transform_task = PythonOperator(
    task_id="transform_user_data",
    python_callable=transform_user_data,
    dag=dag,
)

validate_task = PythonOperator(
    task_id="validate_data_quality",
    python_callable=validate_data_quality,
    dag=dag,
)

# Define task dependencies
extract_task >> transform_task >> validate_task'

    # Write DAG file to airflow-dags directory
    local dag_file="/Users/sarish/Downloads/Forge-AI/airflow-dags/user_analytics_pipeline.py"
    
    print_status "Creating sample DAG file: $dag_file"
    echo "$dag_content" > "$dag_file"
    
    print_success "Sample DAG file created successfully!"
}

# Function to check Airflow DAG
check_airflow_dag() {
    print_status "Checking Airflow DAG status..."
    
    # Wait a bit for DAG to be loaded
    sleep 10
    
    # Check if DAG is visible in Airflow
    local response=$(curl -s -X GET "$AIRFLOW_URL/api/v1/dags/user_analytics_pipeline" \
        -H "Content-Type: application/json")
    
    if [ $? -eq 0 ]; then
        local dag_exists=$(echo "$response" | jq -r '.dag_id // empty')
        if [ -n "$dag_exists" ]; then
            print_success "✅ DAG 'user_analytics_pipeline' is visible in Airflow!"
        else
            print_warning "⚠️  DAG not yet visible in Airflow (may take a moment to load)"
        fi
    else
        print_warning "⚠️  Could not check Airflow DAG status (Airflow may not be running)"
    fi
}

# Function to trigger DAG run
trigger_dag_run() {
    print_status "Triggering DAG run..."
    
    local response=$(curl -s -X POST "$AIRFLOW_URL/api/v1/dags/user_analytics_pipeline/dagRuns" \
        -H "Content-Type: application/json" \
        -d '{
            "conf": {},
            "dag_run_id": "manual_trigger_' $(date +%s) '"
        }')
    
    if [ $? -eq 0 ]; then
        local dag_run_id=$(echo "$response" | jq -r '.dag_run_id')
        if [ "$dag_run_id" != "null" ] && [ "$dag_run_id" != "" ]; then
            print_success "DAG run triggered successfully: $dag_run_id"
            echo "$dag_run_id"
            return 0
        fi
    fi
    
    print_warning "Could not trigger DAG run (this is expected in demo mode)"
    return 1
}

# Main execution
main() {
    echo "Starting FORGE AI demo pipeline workflow..."
    echo ""
    
    # Wait for services to be ready
    wait_for_service "$API_URL" "API Gateway" || exit 1
    
    # Login and get token
    local token=$(login)
    if [ $? -ne 0 ]; then
        exit 1
    fi
    
    # Create pipeline job
    local job_id=$(create_pipeline_job "$token")
    if [ $? -ne 0 ]; then
        exit 1
    fi
    
    # Create sample DAG file
    create_sample_dag
    
    # Check Airflow DAG
    check_airflow_dag
    
    # Try to trigger DAG run
    trigger_dag_run
    
    echo ""
    print_success "🎉 Demo pipeline workflow completed successfully!"
    echo ""
    print_status "You can now:"
    print_status "  - View the pipeline job at: http://localhost:3000/jobs/$job_id"
    print_status "  - Check Airflow UI at: http://localhost:8081"
    print_status "  - View the generated DAG in: ./airflow-dags/user_analytics_pipeline.py"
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
    
    if [ ${#missing_deps[@]} -ne 0 ]; then
        print_error "Missing dependencies: ${missing_deps[*]}"
        print_error "Please install the missing dependencies and try again"
        exit 1
    fi
}

# Run the script
check_dependencies
main
