FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PYTHONPATH=/app \
    PORT=8000

RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 fonts-nanum \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

RUN pip install --upgrade pip \
    && pip install -r requirements.txt \
    && useradd -ms /bin/bash appuser

COPY . .

# /app/data: 도커 볼륨을 붙이는 자리(포스터 하루 사용량). 코드를 옮긴 뒤에 만들고 appuser 소유로 두면 새 볼륨도 이 권한을 받는다
RUN mkdir -p /app/pupoo_ai \
    && find /app -mindepth 1 -maxdepth 1 ! -name pupoo_ai -exec mv {} /app/pupoo_ai/ \; \
    && mkdir -p /app/data \
    && chown -R appuser:appuser /app

USER appuser

EXPOSE 8000

CMD ["sh", "-c", "uvicorn pupoo_ai.app.main:app --host 0.0.0.0 --port ${PORT}"]
