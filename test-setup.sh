#!/bin/bash

# FORGE Setup Test Script
echo "🚀 Testing FORGE AI Platform Setup"
echo "=================================="

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

echo "✅ Docker is running"

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose is not installed. Please install docker-compose and try again."
    exit 1
fi

echo "✅ docker-compose is available"

# Start services
echo "🐳 Starting FORGE services..."
docker-compose up -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be healthy..."
timeout 300 bash -c 'until docker-compose ps | grep -q "healthy"; do sleep 5; done'

if [ $? -eq 0 ]; then
    echo "✅ Services are healthy"
else
    echo "❌ Services failed to become healthy within 5 minutes"
    docker-compose logs
    exit 1
fi

# Test API health
echo "🔍 Testing API health..."
sleep 10  # Give API time to start

if curl -f http://localhost:8000/health > /dev/null 2>&1; then
    echo "✅ API is healthy"
else
    echo "❌ API health check failed"
    exit 1
fi

# Test agent health
echo "🔍 Testing AI agent health..."
if curl -f http://localhost:8001/health > /dev/null 2>&1; then
    echo "✅ AI agent is healthy"
else
    echo "❌ AI agent health check failed"
    exit 1
fi

# Test web app
echo "🔍 Testing web application..."
if curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ Web application is accessible"
else
    echo "❌ Web application is not accessible"
    exit 1
fi

echo ""
echo "🎉 FORGE AI Platform is running successfully!"
echo ""
echo "📱 Access Points:"
echo "   Web UI: http://localhost:3000"
echo "   API Docs: http://localhost:8000/docs"
echo "   Temporal UI: http://localhost:8080"
echo "   Airflow UI: http://localhost:8081 (admin/admin)"
echo ""
echo "🔐 Demo Credentials:"
echo "   Email: admin@acme.test"
echo "   Password: forgeadmin"
echo ""
echo "🚀 Run the demo migration:"
echo "   ./scripts/demo_migration.sh"
echo ""
echo "🛑 To stop all services:"
echo "   docker-compose down"
