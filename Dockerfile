FROM node:22-alpine AS client-build
WORKDIR /app
COPY package.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
RUN npm install --workspace client --include-workspace-root=false
COPY client ./client
RUN npm run build -w client

FROM node:22-bookworm-slim AS api
ENV NODE_ENV=production PUPPETEER_SKIP_DOWNLOAD=true
RUN apt-get update && apt-get install -y --no-install-recommends chromium ca-certificates fonts-liberation && rm -rf /var/lib/apt/lists/*
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
WORKDIR /app
COPY package.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
RUN npm install --workspace server --include-workspace-root=false --omit=dev
COPY server ./server
RUN mkdir -p /app/.wwebjs_auth && chown -R node:node /app
USER node
EXPOSE 4000
CMD ["node","server/src/index.js"]

FROM nginx:1.27-alpine AS web
COPY --from=client-build /app/client/dist /usr/share/nginx/html
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
