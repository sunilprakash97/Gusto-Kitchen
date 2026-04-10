
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p public
ARG API_GATEWAY_BACKEND_URL=http://api-gateway:8070
ENV API_GATEWAY_BACKEND_URL=${API_GATEWAY_BACKEND_URL}
ARG BUILD_AUTH_SECRET=0000000000000000000000000000000000000000000000000000000000000000
ENV AUTH_SECRET=${BUILD_AUTH_SECRET}
ARG BUILD_GOOGLE_CLIENT_ID=docker-build-placeholder.apps.googleusercontent.com
ENV GOOGLE_CLIENT_ID=${BUILD_GOOGLE_CLIENT_ID}
ARG BUILD_GOOGLE_CLIENT_SECRET=docker-build-placeholder
ENV GOOGLE_CLIENT_SECRET=${BUILD_GOOGLE_CLIENT_SECRET}
ARG BUILD_STRIPE_PUBLISHABLE_KEY=
ENV STRIPE_PUBLISHABLE_KEY=${BUILD_STRIPE_PUBLISHABLE_KEY}
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
CMD ["node", "server.js"]
