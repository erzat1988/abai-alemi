FROM node:20-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production PORT=10000 DATA_DIR=/data
EXPOSE 10000
CMD ["node", "server.js"]
