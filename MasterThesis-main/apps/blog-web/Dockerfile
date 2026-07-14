FROM node:22-alpine AS ssg-deps
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/blog-types ./packages/blog-types
COPY apps/blog-web/package.json ./apps/blog-web/
RUN npm ci -w blog-web --include-workspace-root
COPY apps/blog-web ./apps/blog-web

FROM ssg-deps AS build
ARG VITE_STORYBLOK_DELIVERY_API_TOKEN
ARG VITE_STORYBLOK_VERSION=published
ARG VITE_API_GATEWAY_URL=/api-gateway
ARG VITE_BFF_URL=/api-bff
ARG VITE_SSG_BUILD_ALL_INTEGRATIONS=0
ARG VITE_SSG_BUILD_GATEWAY_URL=
ARG VITE_SSG_BUILD_BFF_URL=
ARG BUILD_CACHE_BUST=1

ENV VITE_STORYBLOK_DELIVERY_API_TOKEN=$VITE_STORYBLOK_DELIVERY_API_TOKEN
ENV VITE_STORYBLOK_VERSION=$VITE_STORYBLOK_VERSION
ENV VITE_API_GATEWAY_URL=$VITE_API_GATEWAY_URL
ENV VITE_BFF_URL=$VITE_BFF_URL
ENV VITE_SSG_BUILD_ALL_INTEGRATIONS=$VITE_SSG_BUILD_ALL_INTEGRATIONS
ENV VITE_SSG_BUILD_GATEWAY_URL=$VITE_SSG_BUILD_GATEWAY_URL
ENV VITE_SSG_BUILD_BFF_URL=$VITE_SSG_BUILD_BFF_URL

RUN echo "SSG build cache bust: ${BUILD_CACHE_BUST} version=${VITE_STORYBLOK_VERSION} all_integrations=${VITE_SSG_BUILD_ALL_INTEGRATIONS}" \
  && npm run build -w blog-web

FROM nginx:1.27-alpine
COPY apps/blog-web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/blog-web/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
