# ── Stage 1: Build frontend ──
FROM node:20-alpine AS frontend-builder
WORKDIR /app/packages/frontend
COPY packages/frontend/package*.json ./
RUN npm ci
COPY packages/frontend .
RUN npm run build

# ── Stage 2: Build backend ──
FROM node:20-alpine AS backend-builder
WORKDIR /app/packages/backend
COPY packages/backend/package*.json ./
RUN npm ci
COPY packages/backend .
RUN npx tsc

# ── Stage 3: Production image ──
FROM node:20-alpine
WORKDIR /app/packages/backend
COPY packages/backend/package*.json ./
RUN npm ci --omit=dev
COPY --from=backend-builder /app/packages/backend/dist ./dist
COPY --from=frontend-builder /app/packages/frontend/dist /app/packages/frontend/dist
COPY fleet.json /app/fleet.json
ENV NODE_ENV=production
EXPOSE 3001
CMD ["node", "dist/index.js"]
