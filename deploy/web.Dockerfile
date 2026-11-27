# 프론트엔드를 빌드해서 Caddy 이미지에 넣는다 (빌드 context: 저장소 루트)
FROM node:20-alpine AS build
WORKDIR /app

COPY pupoo_frontend/package.json pupoo_frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY pupoo_frontend/ ./

# BASE_PATH: 앱이 올라가는 하위 경로 (예: /pupoo → kgjdev.com/pupoo)
# API 는 같은 도메인의 {BASE_PATH}/api/* 로 호출 → CORS 불필요
ARG BASE_PATH=/pupoo
ARG VITE_MEDIA_BASE_URL=""
ARG VITE_KAKAO_REST_KEY=""
ARG VITE_NAVER_CLIENT_ID=""
ARG VITE_GOOGLE_CLIENT_ID=""
ARG VITE_KAKAO_MAP_KEY=""
ENV VITE_BASE_PATH=${BASE_PATH} \
    VITE_API_BASE_URL=${BASE_PATH} \
    VITE_AI_BASE_URL=${BASE_PATH}/ai \
    VITE_CDN_BASE_URL= \
    VITE_ASSET_BASE_URL= \
    VITE_MEDIA_BASE_URL=${VITE_MEDIA_BASE_URL} \
    VITE_KAKAO_REST_KEY=${VITE_KAKAO_REST_KEY} \
    VITE_NAVER_CLIENT_ID=${VITE_NAVER_CLIENT_ID} \
    VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID} \
    VITE_KAKAO_MAP_KEY=${VITE_KAKAO_MAP_KEY}

RUN npm run build

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv/pupoo
