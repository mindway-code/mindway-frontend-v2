FROM node:22-bookworm-slim AS dev

WORKDIR /app
ENV NODE_ENV=development
ENV NG_CLI_ANALYTICS=false

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

EXPOSE 4207
CMD ["npm", "run", "start:docker"]
