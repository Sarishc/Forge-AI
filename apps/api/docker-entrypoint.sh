#!/bin/sh
set -e

echo "Starting API server..."
cd /app/apps/api && exec tsx watch src/server.ts

