FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
# Each service copy changes this one value (auth 4001, links 4002, ...)
ENV PORT=4002 NODE_ENV=production
EXPOSE ${PORT}
CMD ["node", "dist/server.js"]
