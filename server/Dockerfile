FROM node:22-bookworm-slim
WORKDIR /app/shared
COPY shared/package*.json ./
RUN npm ci --omit=dev
COPY shared/*.js ./
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/src ./src
ENV NODE_ENV=production PORT=5000
USER node
EXPOSE 5000
CMD ["node", "src/index.js"]
