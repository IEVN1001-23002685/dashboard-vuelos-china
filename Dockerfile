FROM node:24-bookworm

# Prophet se ejecuta desde el backend mediante `python3 predict.py`.
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-venv \
    build-essential \
    python3-dev \
    git \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN python3 -m venv /opt/predictor \
    && /opt/predictor/bin/pip install --no-cache-dir --upgrade pip

ENV PATH="/opt/predictor/bin:${PATH}"

WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci

COPY backend/predictor/requirements.txt /tmp/predictor-requirements.txt
RUN pip install --no-cache-dir -r /tmp/predictor-requirements.txt

COPY docker/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint

ENTRYPOINT ["entrypoint"]
