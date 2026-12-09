FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=/api
ARG VITE_USE_MOCKS=false
ARG VITE_API_TIMEOUT_MS=8000
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_USE_MOCKS=${VITE_USE_MOCKS} \
    VITE_API_TIMEOUT_MS=${VITE_API_TIMEOUT_MS}
RUN npm run build

FROM nginxinc/nginx-unprivileged:alpine AS prod
LABEL org.opencontainers.image.source="https://github.com/DevCommit-Pro/entradasya-frontend"
USER root
RUN apk upgrade --no-cache
COPY --from=builder --chown=101:101 /app/dist /usr/share/nginx/html
COPY --chown=101:101 nginx.conf /etc/nginx/conf.d/default.conf
USER 101
EXPOSE 8080
