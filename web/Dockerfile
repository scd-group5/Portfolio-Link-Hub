# Stage 1: install dependencies and build the Next.js app
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# The API rewrites are fixed at build time, so the Docker service names go in here.
ENV AUTH_URL=http://auth:4001 \
    LINKS_URL=http://links:4002 \
    PROFILE_URL=http://profile:4003 \
    NOTIFICATION_URL=http://notification:4004 \
    REPORT_URL=http://report:4005 \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Stage 2: a small image with only the standalone server and its static files
FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
ENV PORT=3000 HOSTNAME=0.0.0.0 NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.js"]
