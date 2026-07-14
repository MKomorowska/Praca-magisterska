FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY services/api-gateway/package.json ./services/api-gateway/
RUN npm ci -w api-gateway --include-workspace-root
COPY services/api-gateway/tsconfig.json ./services/api-gateway/
COPY services/api-gateway/src ./services/api-gateway/src
RUN npm run build -w api-gateway
RUN npm prune --omit=dev -w api-gateway

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY services/api-gateway/package.json ./services/api-gateway/
COPY --from=build /app/services/api-gateway/dist ./services/api-gateway/dist
WORKDIR /app/services/api-gateway
EXPOSE 3001
CMD ["node", "dist/index.js"]
