FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Poetry
RUN pip install poetry

# Copy Poetry files
COPY apps/agent/pyproject.toml apps/agent/poetry.lock* ./

# Configure Poetry
RUN poetry config virtualenvs.create false

# Install dependencies
RUN poetry install --only=main --no-root

# Copy source code
COPY apps/agent/src ./src

# Set Python path
ENV PYTHONPATH=/app

# Expose port
EXPOSE 8001

# Start command
CMD ["poetry", "run", "python", "-m", "uvicorn", "forge_agent.main:app", "--host", "0.0.0.0", "--port", "8001"]
