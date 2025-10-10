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

# Copy source code - copy to src then add to PYTHONPATH
COPY apps/agent/src ./src

# Set Python path to include src directory
ENV PYTHONPATH=/app/src:$PYTHONPATH

# Set working directory to src
WORKDIR /app/src

EXPOSE 8001

CMD ["python", "-m", "forge_agent.main"]
