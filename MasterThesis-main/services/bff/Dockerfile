FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/blog-types ./packages/blog-types
COPY services/bff/package.json ./services/bff/
RUN npm ci -w bff --include-workspace-root
COPY services/bff/tsconfig.json ./services/bff/
COPY services/bff/src ./services/bff/src
RUN npm run build -w bff
RUN npm prune --omit=dev -w bff

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/blog-types ./packages/blog-types
COPY services/bff/package.json ./services/bff/
COPY --from=build /app/services/bff/dist ./services/bff/dist
WORKDIR /app/services/bff
EXPOSE 3002
CMD ["node", "dist/index.js"]
