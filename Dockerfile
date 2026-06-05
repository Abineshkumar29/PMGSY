# ==========================================
# STAGE 1: Build the React Frontend
# ==========================================
FROM node:24-alpine AS frontend-builder
WORKDIR /app/frontend

# Install dependencies first (caching)
COPY frontend/package.json ./
RUN npm install --legacy-peer-deps

# Copy frontend source and build
COPY frontend/ ./
RUN npm run build

# ==========================================
# STAGE 2: Build the Backend & Run App
# ==========================================
FROM python:3.11-slim
WORKDIR /app

# Install system libraries required for compilation (if any)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies
COPY backend/requirements.txt ./backend/
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy backend source
COPY backend/ ./backend/

# Copy built frontend assets from Stage 1
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Expose Flask / Gunicorn default port
EXPOSE 5000

# Set environment variables
ENV PORT=5000
ENV FLASK_ENV=production

# Run gunicorn server serving Flask and Vite static files
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--chdir", "backend", "app:app"]
