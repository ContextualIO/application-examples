FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --prod --frozen-lockfile
COPY src/ ./src/
USER node
EXPOSE 8081
CMD ["node", "src/index.ts"]
